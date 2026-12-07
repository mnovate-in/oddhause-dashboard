'use client';

import React, { useState, useEffect } from 'react';
import { 
  KeyRound, 
  Lock, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  User, 
  Mail, 
  BadgeCheck 
} from 'lucide-react';
import { useAgency } from '@/context/AgencyContext';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, changePassword, updateOwnProfile, logout } = useAgency();

  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [jobTitle, setJobTitle] = useState(currentUser?.title || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (isOpen && currentUser) {
      setFullName(currentUser.name || '');
      setJobTitle(currentUser.title || '');
      setFeedback(null);
    }
  }, [isOpen, currentUser]);

  if (!isOpen || !currentUser) return null;

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!fullName.trim()) {
      setFeedback({ type: 'error', message: 'Full name cannot be empty.' });
      return;
    }
    setIsSavingProfile(true);
    const res = await updateOwnProfile(fullName.trim(), jobTitle.trim());
    setIsSavingProfile(false);
    if (res.success) {
      setFeedback({ type: 'success', message: 'Your profile details have been updated.' });
    } else {
      setFeedback({ type: 'error', message: res.error || 'Failed to update profile.' });
    }
  };

  // Password strength checks
  const hasMinLength = newPassword.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const isStrong = hasMinLength && hasLetter && hasNumber;
  const passwordsMatch = newPassword && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!newPassword) {
      setFeedback({ type: 'error', message: 'Please enter a new password.' });
      return;
    }

    if (!hasMinLength) {
      setFeedback({ type: 'error', message: 'New password must be at least 8 characters long.' });
      return;
    }

    if (!hasLetter || !hasNumber) {
      setFeedback({ type: 'error', message: 'New password must contain both letters and numbers.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }

    setIsLoading(true);

    try {
      const res = await changePassword(currentPassword, newPassword);

      if (res.success) {
        setFeedback({
          type: 'success',
          message: 'Your password has been changed successfully. Your next login will require this new password.'
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to change password. Please verify your current password.'
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'An unexpected error occurred while updating your password.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div 
        className="w-full max-w-lg bg-white border border-[#E5E5E5] rounded-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E5E5E5] flex items-center justify-between bg-[#FAFAFA]">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#171717]" />
            <h3 className="text-sm font-bold text-[#171717]">Account Profile & Security Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#737373] hover:text-[#171717] p-1 rounded hover:bg-[#E5E5E5]"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs max-h-[85vh] overflow-y-auto">
          {/* User Profile Card */}
          <div className="p-3 bg-[#FAFAFA] border border-[#E5E5E5] rounded flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#171717] text-white font-bold text-sm flex items-center justify-center">
                {currentUser.avatar || currentUser.name.substring(0, 1)}
              </div>
              <div>
                <div className="font-bold text-[#171717] text-xs flex items-center gap-1.5">
                  <span>{currentUser.name}</span>
                  <BadgeCheck size={13} className="text-blue-600" />
                </div>
                <div className="text-[#737373] text-[11px] font-mono mt-0.5">{currentUser.email}</div>
                <div className="text-[10px] text-[#A3A3A3] mt-0.5">{currentUser.title || 'Corporate Member'}</div>
              </div>
            </div>

            <div className="text-right">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'ADMIN'
                  ? 'bg-[#171717] text-white'
                  : currentUser.role === 'CHAIR'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : 'bg-neutral-100 text-[#525252]'
              }`}>
                {currentUser.role}
              </span>
              <div className="text-[10px] text-emerald-700 font-medium mt-1">● Account Active</div>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback && (
            <div className={`p-3 rounded border text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={15} className="text-rose-600 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1 font-medium leading-relaxed">{feedback.message}</div>
            </div>
          )}

          {/* Edit Profile Details Section */}
          <form onSubmit={handleProfileSubmit} className="space-y-3 border-t border-[#F4F4F5] pt-4">
            <div>
              <div className="text-xs font-bold text-[#171717] flex items-center gap-1.5">
                <User size={14} className="text-[#171717]" />
                <span>Personal Details</span>
              </div>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Update your display name and designation shown across the workspace.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#171717]">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#171717]">Designation / Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Creative Lead"
                  className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-3.5 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-semibold rounded disabled:opacity-40 flex items-center gap-1.5 transition-colors"
              >
                {isSavingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          {/* Change Password Section */}
          <form onSubmit={handleSubmit} className="space-y-3.5 border-t border-[#F4F4F5] pt-4">
            <div>
              <div className="text-xs font-bold text-[#171717] flex items-center gap-1.5">
                <KeyRound size={14} className="text-[#171717]" />
                <span>Change Password</span>
              </div>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Ensure your corporate credentials meet enterprise strength requirements.
              </p>
            </div>

            {/* Current Password */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#171717]">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-3 pr-9 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#171717]"
                  tabIndex={-1}
                >
                  {showCurrent ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#171717]">New Password</label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters with letters & numbers"
                  className="w-full pl-3 pr-9 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-[#171717]"
                  tabIndex={-1}
                >
                  {showNew ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>

              {/* Password Strength Validation Badges */}
              {newPassword && (
                <div className="flex items-center gap-2 pt-1 text-[10px]">
                  <span className={`px-1.5 py-0.2 rounded font-mono ${hasMinLength ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-neutral-100 text-[#737373]'}`}>
                    {hasMinLength ? '✓ 8+ chars' : '8+ chars'}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded font-mono ${hasLetter ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-neutral-100 text-[#737373]'}`}>
                    {hasLetter ? '✓ Letters' : 'Letters'}
                  </span>
                  <span className={`px-1.5 py-0.2 rounded font-mono ${hasNumber ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-neutral-100 text-[#737373]'}`}>
                    {hasNumber ? '✓ Numbers' : 'Numbers'}
                  </span>
                </div>
              )}
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[#171717]">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full px-3 py-1.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded text-xs text-[#171717] focus:outline-none focus:border-[#171717] font-mono"
              />
              {confirmPassword && (
                <div className="text-[10px] mt-0.5">
                  {passwordsMatch ? (
                    <span className="text-emerald-700 font-medium">✓ Passwords match</span>
                  ) : (
                    <span className="text-rose-600 font-medium">✗ Passwords do not match</span>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded transition-colors"
              >
                Sign Out of System
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 text-xs text-[#737373] hover:bg-[#F4F4F5] rounded border border-[#E5E5E5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !isStrong || !passwordsMatch}
                  className="px-4 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-semibold rounded disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

