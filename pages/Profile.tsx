import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/authContext';
import { updateUserProfile, uploadImage } from '../services/firebase';
import Layout from '../components/Layout';

const Profile: React.FC = () => {
  const { userProfile, user, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [school, setSchool] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.displayName || '');
      setBio(userProfile.bio || '');
      setSchool(userProfile.schoolId || '');
    }
  }, [userProfile]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && user) {
      setLoading(true);
      try {
        const url = await uploadImage(e.target.files[0], `avatars/${user.uid}`);
        await updateUserProfile(user.uid, { photoURL: url });
        await refreshProfile();
      } catch (error) {
        alert("Failed to upload image");
      }
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateUserProfile(user.uid, {
        displayName: name,
        bio,
        schoolId: school
      });
      await refreshProfile();
      setEditing(false);
    } catch (e) {
      alert("Error updating profile");
    }
    setLoading(false);
  };

  if (!userProfile) return <Layout><div>Loading...</div></Layout>;

  return (
    <Layout>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex flex-col items-center">
          <div className="relative group">
            <img 
              src={userProfile.photoURL} 
              alt="Avatar" 
              className="w-24 h-24 rounded-full object-cover border-4 border-gray-50 dark:border-gray-700"
            />
            <label className="absolute bottom-0 right-0 bg-brand-600 text-white p-2 rounded-full cursor-pointer hover:bg-brand-700 shadow-lg">
              <i className="fas fa-camera text-xs"></i>
              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} disabled={loading} />
            </label>
          </div>

          {!editing ? (
            <div className="text-center mt-4 w-full">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{userProfile.displayName}</h2>
              {userProfile.schoolId && (
                <span className="inline-block mt-1 px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 text-xs rounded-full font-medium">
                  {userProfile.schoolId}
                </span>
              )}
              <p className="text-gray-600 dark:text-gray-300 mt-2 max-w-md mx-auto">{userProfile.bio || "No bio yet."}</p>
              
              <button 
                onClick={() => setEditing(true)} 
                className="mt-6 px-6 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg font-medium transition-colors text-sm"
              >
                Edit Profile
              </button>
            </div>
          ) : (
            <div className="w-full max-w-md mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Display Name</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">School Name</label>
                <input 
                  type="text" 
                  value={school} 
                  onChange={(e) => setSchool(e.target.value)} 
                  placeholder="e.g. Lycée Al Mostaqbal"
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Bio</label>
                <textarea 
                  value={bio} 
                  onChange={(e) => setBio(e.target.value)} 
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none dark:text-white min-h-[100px]"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button 
                  onClick={() => setEditing(false)} 
                  className="flex-1 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave} 
                  disabled={loading}
                  className="flex-1 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
