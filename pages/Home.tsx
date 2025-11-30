import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import PostCard from '../components/PostCard';
import { useAuth } from '../services/authContext';
import { getFeedPosts, getTrendingHashtags } from '../services/firebase';
import { Post, Hashtag } from '../types';
import { Link } from 'react-router-dom';

const Home: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [trendingTags, setTrendingTags] = useState<Hashtag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (user) {
        const feed = await getFeedPosts(user.uid);
        setPosts(feed);
      }
      const trends = await getTrendingHashtags();
      setTrendingTags(trends);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Feed Column */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
             <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Your Feed</h1>
             <Link to="/search" className="text-sm text-brand-600 hover:underline lg:hidden">Browse Trending</Link>
          </div>
          
          {loading ? (
            <div className="space-y-4">
               {[1,2,3].map(i => (
                 <div key={i} className="bg-white dark:bg-gray-800 h-48 rounded-xl animate-pulse"></div>
               ))}
            </div>
          ) : posts.length > 0 ? (
            posts.map(post => (
              <PostCard key={post.id} post={post} onDelete={(id) => setPosts(posts.filter(p => p.id !== id))} />
            ))
          ) : (
             <div className="text-center py-10">
                <i className="fas fa-stream text-4xl text-gray-300 mb-4"></i>
                <p className="text-gray-500">No posts yet. Follow some hashtags!</p>
                <Link to="/search" className="mt-4 inline-block bg-brand-100 text-brand-700 px-4 py-2 rounded-lg font-medium">Find Hashtags</Link>
             </div>
          )}
        </div>

        {/* Sidebar (Desktop) */}
        <div className="hidden lg:block space-y-6">
           <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 sticky top-24">
              <h3 className="font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-100 dark:border-gray-700 pb-2">Trending Schools</h3>
              <div className="space-y-3">
                 {trendingTags.map((tag, idx) => (
                   <Link to={`/hashtag/${tag.id}`} key={tag.id} className="flex items-center justify-between group cursor-pointer">
                      <div className="flex items-center space-x-2">
                         <span className="text-gray-400 font-medium text-sm">#{idx + 1}</span>
                         <div>
                            <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 group-hover:text-brand-600">#{tag.tagName}</p>
                            <p className="text-xs text-gray-400">{tag.postsCount} posts</p>
                         </div>
                      </div>
                   </Link>
                 ))}
                 {trendingTags.length === 0 && <p className="text-sm text-gray-500">No trends yet.</p>}
              </div>
           </div>
        </div>
      </div>
    </Layout>
  );
};

export default Home;
