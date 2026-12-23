import { useState, useEffect, useMemo, useCallback } from 'react';
import { getUsers, getRoles, toggleUserRole, activateUser, resetUserTwoFactor, addMember, getMemberships, removeMembership } from './adminApi.js';
import { memberBody, memberFormProblem, memberErrorWords, memberAddedWords, membershipRows } from './membersModel.js';
import { saveMasterItem } from './masterApi.js';
import { useAccess } from './AccessContext.jsx';
import { isSuperAdminOf, adminPagesFor, userRoleLock, addRoleLock } from './adminReach.js';

var EMPTY_MEMBER = { email: '', name: '', roles: [], places: [] };

/**
 * @param props.workspaces      [{ id, name }] the host app's workspaces (plants…) a
 *                              person can be added to — or
 * @param props.loadWorkspaces  async () => [{ id, name }], as the Access Matrix takes
 * @param props.workspaceLabel  what one is called ('Plant'); default 'Workspace'
 * @param props.companyLabel    what the whole is called ('Company'); default 'Client'
 */
export function useUserRolesController(props) {
  props = props || {};
  var workspaceLabel = props.workspaceLabel || 'Workspace';
  var companyLabel = props.companyLabel || 'Client';
  // A company's admin works in their company only (adminReach.js): what they
  // cannot change is shown locked, with the reason, not left to fail.
  var superAdmin = isSuperAdminOf(useAccess());
  var [users, setUsers] = useState([]);
  var [roles, setRoles] = useState([]);
  var [search, setSearch] = useState('');
  var [loading, setLoading] = useState(true);
  var [error, setError] = useState('');
  var [saving, setSaving] = useState({});
  var [newRoleName, setNewRoleName] = useState('');
  var [creatingRole, setCreatingRole] = useState(false);

  useEffect(function() {
    loadData();
  }, []);

  // ── People in the company: add one, see where they work, take them out ──
  var [workspaces, setWorkspaces] = useState(props.workspaces || []);
  var [member, setMember] = useState(EMPTY_MEMBER);
  var [addingMember, setAddingMember] = useState(false);
  var [memberError, setMemberError] = useState('');
  var [memberNotice, setMemberNotice] = useState('');
  var [placesOpenFor, setPlacesOpenFor] = useState(null);
  var [places, setPlaces] = useState({});        // userId → rows | 'loading' | { error }

  useEffect(function() {
    if (props.workspaces) { setWorkspaces(props.workspaces); return; }
    if (typeof props.loadWorkspaces !== 'function') return;
    var live = true;
    Promise.resolve(props.loadWorkspaces()).then(function(list) {
      if (live) setWorkspaces(Array.isArray(list) ? list : []);
    }, function() { if (live) setWorkspaces([]); });
    return function() { live = false; };
  }, [props.workspaces, props.loadWorkspaces]);

  var setMemberField = useCallback(function(field, value) {
    setMember(function(prev) { var next = { ...prev }; next[field] = value; return next; });
  }, []);

  // A tick in a list field (roles, places): on when off, off when on.
  var toggleMemberPick = useCallback(function(field, value) {
    setMember(function(prev) {
      var list = prev[field] || [];
      var next = { ...prev };
      next[field] = list.indexOf(value) > -1 ? list.filter(function(v) { return v !== value; }) : list.concat([value]);
      return next;
    });
  }, []);

  var submitMember = useCallback(async function() {
    var problem = memberFormProblem(member);
    if (problem) { setMemberError(problem); return; }
    setAddingMember(true);
    setMemberError('');
    setMemberNotice('');
    try {
      var result = await addMember(memberBody(member));
      setMemberNotice(memberAddedWords(result, member.email));
      setMember(EMPTY_MEMBER);
      setUsers(await getUsers());
      if (result && result.user && result.memberships) {
        var uid = result.user.id;
        setPlaces(function(prev) { var next = { ...prev }; next[uid] = membershipRows(result.memberships, workspaces, companyLabel); return next; });
      }
    } catch (err) {
      setMemberError(memberErrorWords(err, workspaceLabel, companyLabel));
    } finally {
      setAddingMember(false);
    }
  }, [member, workspaces, workspaceLabel, companyLabel]);

  var loadPlaces = useCallback(async function(userId) {
    setPlaces(function(prev) { var next = { ...prev }; next[userId] = 'loading'; return next; });
    try {
      var data = await getMemberships(userId);
      setPlaces(function(prev) { var next = { ...prev }; next[userId] = membershipRows(data && data.memberships, workspaces, companyLabel); return next; });
    } catch (err) {
      setPlaces(function(prev) { var next = { ...prev }; next[userId] = { error: memberErrorWords(err, workspaceLabel, companyLabel) }; return next; });
    }
  }, [workspaces, workspaceLabel, companyLabel]);

  // "Where they work": opens (and reads) one person's places; again, closes.
  var togglePlaces = useCallback(function(userId) {
    if (placesOpenFor === userId) { setPlacesOpenFor(null); return; }
    setPlacesOpenFor(userId);
    loadPlaces(userId);
  }, [placesOpenFor, loadPlaces]);

  // Out of one workspace, or (row of the whole company) out of the company.
  var removePlace = useCallback(async function(userId, row) {
    var key = userId + ':place:' + row.key;
    setSaving(function(prev) { var next = { ...prev }; next[key] = true; return next; });
    setMemberError('');
    try {
      await removeMembership(userId, row.mtId2 || null);
      if (!row.mtId2) {
        setUsers(await getUsers());
        setPlacesOpenFor(null);
      } else {
        await loadPlaces(userId);
      }
    } catch (err) {
      setMemberError(memberErrorWords(err, workspaceLabel, companyLabel));
    } finally {
      setSaving(function(prev) { var next = { ...prev }; delete next[key]; return next; });
    }
  }, [loadPlaces, workspaceLabel, companyLabel]);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      var [usersData, rolesData] = await Promise.all([getUsers(), getRoles()]);
      setUsers(usersData);
      setRoles(rolesData.filter(function(r) { return r.name !== 'Super Admin'; }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  var filteredUsers = useMemo(function() {
    if (!search.trim()) return users;
    var q = search.toLowerCase();
    return users.filter(function(u) {
      return (u.name && u.name.toLowerCase().includes(q)) ||
             (u.email && u.email.toLowerCase().includes(q));
    });
  }, [users, search]);

  var handleToggle = useCallback(async function(userId, roleId, currentlyAssigned) {
    var key = userId + ':' + roleId;
    setSaving(function(prev) { var next = { ...prev }; next[key] = true; return next; });

    try {
      await toggleUserRole({ userId, roleId, assign: !currentlyAssigned });
      setUsers(function(prev) {
        return prev.map(function(u) {
          if (u.id !== userId) return u;
          var newRoles;
          if (currentlyAssigned) {
            newRoles = u.roles.filter(function(r) { return r.id !== roleId; });
          } else {
            var role = roles.find(function(r) { return r.id === roleId; });
            // Given by a company's admin: held in the company, so theirs to take back.
            newRoles = u.roles.concat(role ? [superAdmin ? role : Object.assign({}, role, { heldIn: 'company' })] : []);
          }
          return { ...u, roles: newRoles };
        });
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(function(prev) { var next = { ...prev }; delete next[key]; return next; });
    }
  }, [roles, superAdmin]);

  // For someone whose activation mail never arrived. The server also grants
  // the app's sign-up roles, so the row is reloaded rather than patched.
  var handleActivate = useCallback(async function(userId) {
    var key = userId + ':activate';
    setSaving(function(prev) { var next = { ...prev }; next[key] = true; return next; });
    setError('');
    try {
      await activateUser(userId);
      var usersData = await getUsers();
      setUsers(usersData);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(function(prev) { var next = { ...prev }; delete next[key]; return next; });
    }
  }, []);

  // Someone lost the phone with their authenticator app: clear their second
  // step. They sign in with an emailed code until they set one up again.
  var handleResetTwoFactor = useCallback(async function(userId) {
    var key = userId + ':2fa';
    setSaving(function(prev) { var next = { ...prev }; next[key] = true; return next; });
    setError('');
    try {
      await resetUserTwoFactor(userId);
      var usersData = await getUsers();
      setUsers(usersData);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(function(prev) { var next = { ...prev }; delete next[key]; return next; });
    }
  }, []);

  // A new role becomes a column here and in the Access Matrix: both read the
  // role list from the server. Creating one is Super Admin only; anyone else
  // gets the server's refusal as the error.
  var createRole = useCallback(async function() {
    var name = newRoleName.trim();
    if (!name) return;
    setCreatingRole(true);
    setError('');
    try {
      var made = await saveMasterItem('roles', { name: name });
      setRoles(function(prev) { return prev.concat([{ id: made.id, name: name }]); });
      setNewRoleName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingRole(false);
    }
  }, [newRoleName]);

  function isAssigned(user, roleId) {
    return user.roles && user.roles.some(function(r) { return r.id === roleId; });
  }

  return {
    users: filteredUsers,
    roles,
    search,
    setSearch,
    loading,
    error,
    saving,
    handleToggle,
    handleActivate,
    handleResetTwoFactor,
    isAssigned,
    newRoleName,
    setNewRoleName,
    creatingRole,
    createRole,
    reload: loadData,
    adminPages: adminPagesFor(superAdmin),
    // (user, role) → why that cell cannot change, or null.
    cellLock: function(user, role) { return userRoleLock(user, role, superAdmin); },
    addRoleLock: addRoleLock(superAdmin),
    // People in the company.
    workspaces,
    workspaceLabel,
    companyLabel,
    member,
    setMemberField,
    toggleMemberPick,
    submitMember,
    addingMember,
    memberError,
    memberNotice,
    placesOpenFor,
    togglePlaces,
    places,
    removePlace,
  };
}
