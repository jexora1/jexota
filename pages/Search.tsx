import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { searchHashtags, getTrendingHashtags } from '../services/firebase';
import { Hashtag } from '../types';
import { Link } from 'react-router-dom';

const Search: React.FC = () => {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<Hashtag[]>([]);
  const [trending, setTrending] = useState<Hashtag[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getTrendingHashtags().then(setTrending);
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    setLoading(true);
    const res = await searchHashtags(term);
    setResults(res);
    setLoading(false);
  };

  return (
    <Layout>
      <div className="mb-8">
        <form onSubmit={handleSearch} className="relative">
          <i className="fas fa-search absolute left-4 top-3.5 text-gray-400"></i>
          <input 
            type="text" 
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search hashtags or schools..."
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
          />
        </form>
      </div>

      {results.length > 0 ? (
        <div className="mb-8">
           <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Search Results</h2>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {results.map(tag => (
               <Link to={`/hashtag/${tag.id}`} key={tag.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 flex justify-between items-center hover:shadow-md transition-shadow">
                  <div>
                     <p className="font-bold text-brand-600">#{tag.tagName}</p>
                     <p className="text-sm text-gray-500">{tag.schoolId}</p>
                  </div>
                  <div className="text-right">
                     <span className="block text-xs font-bold text-gray-900 dark:text-white">{tag.postsCount}</span>
                     <span className="text-xs text-gray-400">posts</span>
                  </div>
               </Link>
             ))}
           </div>
        </div>
      ) : term && !loading ? (
        <div className="text-center text-gray-500 mb-8">No results found.</div>
      ) : null}

      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <i className="fas fa-fire text-orange-500 mr-2"></i> Trending Now
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           {trending.map(tag => (
               <Link to={`/hashtag/${tag.id}`} key={tag.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 flex justify-between items-center hover:shadow-md transition-shadow">
                  <div>
                     <p className="font-bold text-gray-900 dark:text-white">#{tag.tagName}</p>
                     <p className="text-xs text-gray-500">{tag.schoolId}</p>
                  </div>
                  <div className="bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">
                     <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{tag.followersCount} followers</span>
                  </div>
               </Link>
           ))}
        </div>
      </div>
    </Layout>
  );
};

export default Search;
