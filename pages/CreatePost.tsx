import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../services/authContext';
import { createHashtag, searchHashtags, createPost, uploadImage } from '../services/firebase';
import { Hashtag } from '../types';

const CreatePost: React.FC = () => {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<Hashtag | null>(null);
  const [tagSearch, setTagSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Hashtag[]>([]);
  const [isCreatingTag, setIsCreatingTag] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearchTags = async (val: string) => {
    setTagSearch(val);
    if (val.length > 1) {
      const results = await searchHashtags(val);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handleCreateTag = async () => {
    if (!user || !userProfile || !tagSearch) return;
    try {
      const newTag = await createHashtag(tagSearch, userProfile.schoolId || 'General', user.uid);
      setSelectedTag(newTag);
      setTagSearch('');
      setIsCreatingTag(false);
    } catch (e) {
      alert("Error creating tag");
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    if (!user || !userProfile || !selectedTag || !text.trim()) {
      alert("Please add text and select a hashtag.");
      return;
    }
    
    setLoading(true);
    try {
      let imageUrls: string[] = [];
      if (imageFile) {
        const url = await uploadImage(imageFile, `posts/${user.uid}`);
        imageUrls.push(url);
      }
      
      await createPost(user.uid, text, imageUrls, selectedTag, userProfile);
      navigate('/');
    } catch (e) {
      console.error(e);
      alert("Failed to post");
    }
    setLoading(false);
  };

  return (
    <Layout>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-100 dark:border-gray-700">
        <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Create Post</h2>
        
        {/* Hashtag Selector */}
        <div className="mb-6 relative">
           <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hashtag (Required)</label>
           
           {selectedTag ? (
             <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg border border-blue-100 dark:border-blue-800">
                <span className="font-bold text-brand-700 dark:text-brand-300">#{selectedTag.tagName}</span>
                <button onClick={() => setSelectedTag(null)} className="text-gray-500 hover:text-red-500">
                  <i className="fas fa-times"></i>
                </button>
             </div>
           ) : (
             <>
               <input 
                 type="text" 
                 value={tagSearch} 
                 onChange={(e) => handleSearchTags(e.target.value)}
                 placeholder="Search or create hashtag (e.g. lycee_tech)"
                 className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:bg-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
               />
               
               {/* Dropdown */}
               {(searchResults.length > 0 || tagSearch.length > 0) && (
                 <div className="absolute z-10 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg mt-1 shadow-lg max-h-48 overflow-y-auto">
                    {searchResults.map(tag => (
                      <div 
                        key={tag.id} 
                        onClick={() => { setSelectedTag(tag); setTagSearch(''); setSearchResults([]); }}
                        className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer flex justify-between"
                      >
                         <span className="font-medium text-gray-800 dark:text-gray-200">#{tag.tagName}</span>
                         <span className="text-xs text-gray-500">{tag.schoolId}</span>
                      </div>
                    ))}
                    {tagSearch.length > 0 && (
                      <div 
                        onClick={handleCreateTag}
                        className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer text-brand-600 font-semibold border-t dark:border-gray-700"
                      >
                         + Create new tag "#{tagSearch}"
                      </div>
                    )}
                 </div>
               )}
             </>
           )}
        </div>

        {/* Text Area */}
        <textarea 
          value={text} 
          onChange={(e) => setText(e.target.value)}
          placeholder="What's happening in your school?"
          className="w-full h-32 p-4 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none dark:text-white mb-4 resize-none"
        ></textarea>

        {/* Image Upload */}
        <div className="mb-6">
           <label className="flex items-center space-x-2 cursor-pointer w-fit text-brand-600 hover:text-brand-700 dark:text-brand-400">
              <i className="fas fa-image text-xl"></i>
              <span className="font-medium">Add Photo</span>
              <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
           </label>
           
           {imagePreview && (
             <div className="mt-4 relative inline-block">
               <img src={imagePreview} alt="Preview" className="h-32 rounded-lg border border-gray-200 dark:border-gray-700" />
               <button 
                 onClick={() => { setImageFile(null); setImagePreview(null); }}
                 className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-sm"
               >
                 <i className="fas fa-times text-xs"></i>
               </button>
             </div>
           )}
        </div>

        <button 
          onClick={handleSubmit} 
          disabled={loading}
          className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-brand-500/30 transition-all disabled:opacity-50"
        >
          {loading ? 'Posting...' : 'Share Post'}
        </button>
      </div>
    </Layout>
  );
};

export default CreatePost;
