import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { UserAccount } from '../types';
import { createOrUpdateAuthUser, updateAuthUserPassword } from '../lib/firebase';
import UserFormModal from './UserFormModal';
import { Users, Plus, Shield, User, Mail, Edit2, Trash2, Key, Loader2, Code } from 'lucide-react';

interface TeamManagementProps {
  currentUser: UserAccount | null;
}

export default function TeamManagement({ currentUser }: TeamManagementProps) {
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null); // To show loading state on specific buttons
  
  // States for 2-digit deletion confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [confirmCode, setConfirmCode] = useState<string>('');
  const [inputCode, setInputCode] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin') {
      return;
    }

    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const users: UserAccount[] = [];
      snapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() } as UserAccount);
      });
      setUsersList(users);
      setLoading(false);
    }, (error) => {
      console.error("Failed to fetch users list:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  if (!currentUser || currentUser.role !== 'admin') {
    return null; // Only Admins can see this component
  }

  const handleSaveUser = async (userData: {
    email: string;
    username: string;
    name: string;
    role: 'admin' | 'developer' | 'staff';
    password?: string;
    id?: string;
  }) => {
    setStatusMsg(null);
    const oldId = userData.id;
    const newId = userData.email.toLowerCase();

    // Check if the username is already registered to a different account
    const isUsernameTaken = usersList.some(
      u => u.username?.toLowerCase() === userData.username.toLowerCase() && u.id !== oldId
    );
    if (isUsernameTaken) {
      throw new Error(`The username "@${userData.username}" is already in use. Please choose a different one.`);
    }

    // Check if the email is already registered to a different account
    const isEmailTaken = usersList.some(
      u => u.email.toLowerCase() === newId && u.id !== oldId
    );
    if (isEmailTaken) {
      throw new Error(`The email address "${userData.email}" is already in use by another team member.`);
    }

    try {
      let uid = '';
      let authActionAttempted = false;
      let authActionSucceeded = false;
      let authErrorDetail = '';

      if (!oldId) {
        // Creating a new user! Create Auth record first if password is provided
        if (userData.password) {
          authActionAttempted = true;
          try {
            uid = await createOrUpdateAuthUser(userData.email, userData.password);
            authActionSucceeded = true;
          } catch (authErr: any) {
            console.warn("Auth account creation bypassed/failed:", authErr);
            authErrorDetail = authErr.message || String(authErr);
          }
        }
      } else {
        // Editing an existing user
        const existingUser = usersList.find(u => u.id === oldId);
        uid = existingUser?.uid || '';

        // If they changed the password, we update the Auth record
        if (userData.password && existingUser) {
          authActionAttempted = true;
          try {
            // Update password using our utility helper
            await updateAuthUserPassword(userData.email, existingUser.password || 'password123', userData.password);
            authActionSucceeded = true;
          } catch (authErr: any) {
            console.warn("Auth password update bypassed/failed:", authErr);
            authErrorDetail = authErr.message || String(authErr);
          }
        }
      }

      // Write user details into Firestore (under the current email ID)
      const userRef = doc(db, 'users', newId);
      const updatedProfile: Partial<UserAccount> = {
        email: userData.email,
        username: userData.username.toLowerCase(),
        name: userData.name,
        role: userData.role,
        uid: uid || newId,
        ...(userData.password && { password: userData.password }), // Store password for Admin references
      };

      if (!oldId) {
        updatedProfile.createdAt = Date.now();
      } else {
        const existingUser = usersList.find(u => u.id === oldId);
        if (existingUser) {
          updatedProfile.createdAt = existingUser.createdAt || Date.now();
        }
      }

      // If they changed the email, delete the old document and old username mapping
      if (oldId && oldId.toLowerCase() !== newId) {
        const oldUserRef = doc(db, 'users', oldId.toLowerCase());
        await deleteDoc(oldUserRef).catch(e => console.warn("Failed to delete old user document:", e));
      }

      if (oldId) {
        // Clean up old username map if username changed OR if the email changed
        const existingUser = usersList.find(u => u.id === oldId);
        if (existingUser && existingUser.username && 
            (existingUser.username.toLowerCase() !== userData.username.toLowerCase() || oldId.toLowerCase() !== newId)) {
          const oldUsernameRef = doc(db, 'usernames', existingUser.username.toLowerCase());
          await deleteDoc(oldUsernameRef).catch(e => console.warn("Failed to delete old username mapping:", e));
        }
      }

      await setDoc(userRef, updatedProfile, { merge: true });
      
      // Also register the public username lookup mapping
      await setDoc(doc(db, 'usernames', userData.username.toLowerCase()), {
        email: userData.email.toLowerCase()
      });
      
      let successText = `Successfully ${oldId ? 'updated' : 'registered'} team member ${userData.name}!`;
      
      if (authActionAttempted && !authActionSucceeded) {
        if (authErrorDetail.includes('auth/operation-not-allowed')) {
          successText += " (Note: Firebase Email/Password provider is disabled in your console. The account was added to the directory and must log in using Google/Gmail Sign-In.)";
        } else {
          successText += ` (Note: Saved in directory database, but Firebase Auth failed: ${authErrorDetail})`;
        }
      } else if (!userData.id && !userData.password) {
        successText += " (Pre-registered for Google/Gmail Sign-In only.)";
      }

      setStatusMsg({
        type: 'success',
        text: successText,
      });
    } catch (err: any) {
      console.error(err);
      throw new Error(err.message || 'Error occurred while saving team member.');
    }
  };

  const initiateDelete = (userToDelete: UserAccount) => {
    if (userToDelete.email === currentUser.email) {
      alert("You cannot delete your own admin account.");
      return;
    }
    // Generate a random 2-digit confirmation code
    const code = Math.floor(10 + Math.random() * 90).toString();
    setConfirmCode(code);
    setInputCode('');
    setDeleteError(null);
    setDeleteTarget(userToDelete);
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    if (inputCode.trim() !== confirmCode) {
      setDeleteError('Incorrect confirmation code. Please enter the correct 2-digit code.');
      return;
    }

    setActionLoading(deleteTarget.id);
    setStatusMsg(null);
    setDeleteError(null);

    try {
      // Remove from Firestore
      await deleteDoc(doc(db, 'users', deleteTarget.id));
      if (deleteTarget.username) {
        await deleteDoc(doc(db, 'usernames', deleteTarget.username.toLowerCase())).catch(e => console.warn("Failed to delete username mapping:", e));
      }
      
      setStatusMsg({
        type: 'success',
        text: `Removed team member ${deleteTarget.name} from directory.`,
      });
      setDeleteTarget(null);
    } catch (err: any) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: `Failed to remove user: ${err.message}`,
      });
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-50/50 p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">User Account Management</h2>
            <p className="text-xs text-slate-500">Create, edit, or remove staff and administrative portal users</p>
          </div>
        </div>

        <button
          onClick={() => {
            setSelectedUser(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 self-start sm:self-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`mt-4 rounded-lg p-3 text-xs font-semibold ${
            statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      ) : usersList.length === 0 ? (
        <div className="text-center py-8 text-sm text-slate-500">
          No team members currently registered.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-150 bg-white">
          <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Team Member</th>
                <th className="px-5 py-3">Permission Level</th>
                <th className="px-5 py-3">Credential Password</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {usersList.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          <span>{user.name}</span>
                          {user.username && (
                            <span className="text-[10px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded-md font-mono font-medium border border-indigo-100">
                              @{user.username}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail className="h-3 w-3" />
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        user.role === 'admin'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                          : user.role === 'developer'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {user.role === 'admin' ? (
                        <>
                          <Shield className="h-3 w-3" />
                          <span>Admin</span>
                        </>
                      ) : user.role === 'developer' ? (
                        <>
                          <Code className="h-3 w-3" />
                          <span>Developer</span>
                        </>
                      ) : (
                        <>
                          <User className="h-3 w-3" />
                          <span>Staff</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600 flex items-center gap-1.5 pt-4.5">
                    <Key className="h-3.5 w-3.5 text-slate-400" />
                    <span>{user.password || '••••••••'}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                        title="Edit User details"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => initiateDelete(user)}
                        disabled={actionLoading === user.id}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-red-600 transition-colors disabled:opacity-50"
                        title="Delete User"
                      >
                        {actionLoading === user.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <UserFormModal
          user={selectedUser}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveUser}
        />
      )}

      {/* 2-Digit Deletion Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-150">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-6 w-6 animate-bounce" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">Confirm Account Deletion</h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Are you sure you want to completely remove <strong className="text-slate-800">{deleteTarget.name}</strong> ({deleteTarget.email}) from the system? This process is irreversible.
                </p>
              </div>

              <form onSubmit={handleConfirmDelete} className="w-full space-y-4 pt-1">
                {deleteError && (
                  <div className="rounded-lg bg-red-50 p-2.5 text-[11px] font-semibold text-red-600">
                    {deleteError}
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 flex flex-col items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Enter Code to Confirm
                  </span>
                  <div className="text-3xl font-black tracking-wider text-indigo-600 select-none mb-3">
                    {confirmCode}
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="--"
                    className="w-16 text-center text-2xl font-black bg-white border-2 border-slate-200 rounded-lg py-1 focus:border-red-500 focus:ring-1 focus:ring-red-150 focus:outline-none transition-all"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="flex-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition-colors shadow-xs"
                  >
                    Confirm Delete
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
