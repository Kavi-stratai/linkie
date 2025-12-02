import React, { useEffect, useState } from 'react';
import { getTrackingData } from '../services/supabaseService';
import { PostTrackingRecord } from '../types';
import { BarChart3, ExternalLink, ThumbsUp, MessageCircle, Eye } from 'lucide-react';

export const PostTracking = () => {
  const [data, setData] = useState<PostTrackingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const records = await getTrackingData();
    setData(records);
    setLoading(false);
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-[#F8FAFC]">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-200 flex items-center justify-center">
            <BarChart3 className="text-violet-600" size={24} />
          </div>
          <div>
             <h1 className="text-2xl font-bold text-gray-900">Performance Analytics</h1>
             <p className="text-gray-500 text-sm">Track your LinkedIn post engagement</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading metrics...</div>
        ) : data.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
            <p className="text-gray-500 font-medium">No posts tracked yet.</p>
            <p className="text-sm text-gray-400 mt-1">Posts will appear here after you publish them.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {data.map((post) => (
              <div key={post.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-6 items-start hover:shadow-md transition-shadow">
                <div className="flex-1">
                  <h3 className="font-bold text-gray-900 text-lg mb-2">{post.title || "Untitled Post"}</h3>
                  <p className="text-gray-500 text-sm line-clamp-2 mb-4">{post.content_preview}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span className="bg-gray-50 px-2 py-1 rounded-md border border-gray-200">
                      {new Date(post.posted_on).toLocaleDateString()}
                    </span>
                    {post.linkedin_post_url && (
                      <a href={post.linkedin_post_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-violet-600 hover:underline">
                        View on LinkedIn <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
                
                <div className="flex gap-4 w-full md:w-auto">
                  <MetricCard icon={<ThumbsUp size={16} />} label="Likes" value={post.likes} color="text-blue-500" />
                  <MetricCard icon={<MessageCircle size={16} />} label="Comments" value={post.comments} color="text-green-500" />
                  <MetricCard icon={<Eye size={16} />} label="Views" value={post.views} color="text-orange-500" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const MetricCard = ({ icon, label, value, color }: any) => (
  <div className="flex-1 md:w-24 bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
    <div className={`flex justify-center mb-1 ${color}`}>{icon}</div>
    <div className="font-bold text-gray-900 text-lg">{value}</div>
    <div className="text-[10px] text-gray-400 uppercase tracking-wide font-bold">{label}</div>
  </div>
);