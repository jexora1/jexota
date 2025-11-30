import React, { useState } from 'react';
import { Post, Comment, UserProfile } from '../types';
import { toggleLikePost, addComment, getComments, deletePost } from '../services/firebase';
import { useAuth } from '../services/authContext';
import { Link } from 'react-router-dom';

interface PostCardProps {
  post: Post;
  onDelete?: (id: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, onDelete }) => {
  const { user, userProfile } = useAuth();
  const [liked, setLiked] = useState(user ? post.likedBy.includes(user.uid) : false);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  const handleLike = async () => {
    if (!user) return;
    
    // Optimistic UI
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount(prev => newLiked ? prev + 1 : prev - 1);

    try {
      await toggleLikePost(post.id, user.uid, liked);
    } catch (error) {
      // Revert if failed
      setLiked(!newLiked);
      setLikesCount(prev => !newLiked ? prev + 1 : prev - 1);
    }
  };

  const toggleComments = async () => {
    if (!showComments) {
      const fetched = await getComments(post.id);
      setComments(fetched);
    }
    setShowComments(!showComments);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile || !newComment.trim()) return;

    setCommentLoading(true);
    try {
      await addComment(post.id, user.uid, userProfile, newComment);
      const newCmnt: Comment = {
        id: `temp-${Date.now()}`,
        postId: post.id,
        authorUid: user.uid,
        authorName: userProfile.displayName,
        authorPhotoURL: userProfile.photoURL,
        text: newComment,
        createdAt: Date.now()
      };
      setComments([...comments, newCmnt]);
      setNewComment('');
    } catch (err) {
      console.error(err);
    } finally {
      setCommentLoading(false);
    }
  };
  
  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this post?")) {
      await deletePost(post.id);
      if (onDelete) onDelete(post.id);
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <img src={post.authorPhotoURL} alt={post.authorName} className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-gray-600" />
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{post.authorName}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
               {new Date(post.createdAt).toLocaleDateString()} • <Link to={`/hashtag/${post.hashtagId}`} className="text-brand-600 font-medium hover:underline">#{post.hashtagName}</Link>
            </p>
          </div>
        </div>
        {user?.uid === post.authorUid && (
          <button onClick={handleDelete} className="text-gray-400 hover:text-red-500">
            <i className="fas fa-trash"></i>
          </button>
        )}
      </div>

      {/* Content */}
      <div className="px-4 pb-2">
        <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap mb-3 text-base leading-relaxed">{post.text}</p>
        
        {post.images && post.images.length > 0 && (
          <div className="w-full mt-3">
             {post.images.map((img, idx) => (
               <img 
                 key={idx} 
                 src={img} 
                 alt="Post content" 
                 className="w-full h-auto max-h-[500px] object-cover rounded-lg border border-gray-100 dark:border-gray-700" 
               />
             ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 flex items-center space-x-6 border-t border-gray-100 dark:border-gray-700 mt-2">
        <button 
          onClick={handleLike} 
          className={`flex items-center space-x-2 ${liked ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'} hover:text-red-500 transition-colors`}
        >
          <i className={`${liked ? 'fas' : 'far'} fa-heart text-xl`}></i>
          <span className="font-medium">{likesCount}</span>
        </button>
        
        <button 
          onClick={toggleComments}
          className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 hover:text-brand-600 transition-colors"
        >
          <i className="far fa-comment text-xl"></i>
          <span className="font-medium">{comments.length || post.commentsCount}</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="bg-gray-50 dark:bg-gray-700/30 p-4 border-t border-gray-100 dark:border-gray-700 animate-fade-in">
          <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
            {comments.map((c) => (
              <div key={c.id} className="flex space-x-2">
                 <img src={c.authorPhotoURL} className="w-8 h-8 rounded-full object-cover" />
                 <div className="bg-white dark:bg-gray-800 p-2.5 rounded-2xl rounded-tl-none shadow-sm flex-1 border border-gray-100 dark:border-gray-600">
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-0.5">{c.authorName}</p>
                    <p className="text-sm text-gray-800 dark:text-gray-200">{c.text}</p>
                 </div>
              </div>
            ))}
            {comments.length === 0 && <p className="text-center text-gray-400 text-sm italic">No comments yet. Be the first!</p>}
          </div>
          <form onSubmit={handleSubmitComment} className="flex gap-2">
             <input 
               type="text" 
               value={newComment} 
               onChange={(e) => setNewComment(e.target.value)}
               placeholder="Write a comment..."
               className="flex-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-white"
             />
             <button disabled={commentLoading} type="submit" className="text-brand-600 disabled:opacity-50 font-bold px-2 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-full transition-colors">
               <i className="fas fa-paper-plane"></i>
             </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default PostCard;