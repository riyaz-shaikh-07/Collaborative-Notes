import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  FileText,
  Edit,
  Trash2,
  UserPlus,
  UserMinus,
  Eye,
  Link as LinkIcon,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { api } from '../services/api';
import { ActivityLog, ActivityAction, PaginatedResponse } from '../types';
import { Loading, Button } from '../components/common';

const actionIcons: Record<ActivityAction, React.ElementType> = {
  [ActivityAction.CREATED_NOTE]: FileText,
  [ActivityAction.EDITED_NOTE]: Edit,
  [ActivityAction.DELETED_NOTE]: Trash2,
  [ActivityAction.ADDED_COLLABORATOR]: UserPlus,
  [ActivityAction.REMOVED_COLLABORATOR]: UserMinus,
  [ActivityAction.VIEWED_NOTE]: Eye,
  [ActivityAction.GENERATED_SHARE_LINK]: LinkIcon
};

const actionLabels: Record<ActivityAction, string> = {
  [ActivityAction.CREATED_NOTE]: 'Created note',
  [ActivityAction.EDITED_NOTE]: 'Edited note',
  [ActivityAction.DELETED_NOTE]: 'Deleted note',
  [ActivityAction.ADDED_COLLABORATOR]: 'Added collaborator',
  [ActivityAction.REMOVED_COLLABORATOR]: 'Removed collaborator',
  [ActivityAction.VIEWED_NOTE]: 'Viewed note',
  [ActivityAction.GENERATED_SHARE_LINK]: 'Generated share link'
};

const actionColors: Record<ActivityAction, string> = {
  [ActivityAction.CREATED_NOTE]: 'text-green-600 bg-green-100',
  [ActivityAction.EDITED_NOTE]: 'text-blue-600 bg-blue-100',
  [ActivityAction.DELETED_NOTE]: 'text-red-600 bg-red-100',
  [ActivityAction.ADDED_COLLABORATOR]: 'text-purple-600 bg-purple-100',
  [ActivityAction.REMOVED_COLLABORATOR]: 'text-orange-600 bg-orange-100',
  [ActivityAction.VIEWED_NOTE]: 'text-gray-600 bg-gray-100',
  [ActivityAction.GENERATED_SHARE_LINK]: 'text-indigo-600 bg-indigo-100'
};

export const ActivitiesPage: React.FC = () => {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState<Record<string, number>>({});

  useEffect(() => {
    fetchActivities();
    fetchStats();
  }, [page]);

  const fetchActivities = async () => {
    setIsLoading(true);
    try {
      const response = await api.getActivities(page, 20);
      setActivities(response.data);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.getActivityStats();
      setStats(response);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Activity Log</h1>
        <p className="text-gray-600 mt-1">Track your recent actions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Notes Created"
          value={stats[ActivityAction.CREATED_NOTE] || 0}
          icon={FileText}
          color="text-green-600 bg-green-100"
        />
        <StatCard
          label="Notes Edited"
          value={stats[ActivityAction.EDITED_NOTE] || 0}
          icon={Edit}
          color="text-blue-600 bg-blue-100"
        />
        <StatCard
          label="Notes Viewed"
          value={stats[ActivityAction.VIEWED_NOTE] || 0}
          icon={Eye}
          color="text-gray-600 bg-gray-100"
        />
        <StatCard
          label="Collaborators Added"
          value={stats[ActivityAction.ADDED_COLLABORATOR] || 0}
          icon={UserPlus}
          color="text-purple-600 bg-purple-100"
        />
      </div>

      {/* Activity list */}
      <div className="bg-white rounded-xl border border-gray-200">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loading text="Loading activities..." />
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No activities yet</h3>
            <p className="text-gray-600">Your actions will appear here</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {activities.map((activity) => {
              const Icon = actionIcons[activity.action] || Activity;
              const color = actionColors[activity.action] || 'text-gray-600 bg-gray-100';

              return (
                <li key={activity.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg ${color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">
                        {actionLabels[activity.action]}
                      </p>
                      {activity.note_title && (
                        <p className="text-sm text-gray-600 mt-0.5">
                          {activity.note_id ? (
                            <Link
                              to={`/notes/${activity.note_id}`}
                              className="text-sky-600 hover:underline"
                            >
                              {activity.note_title}
                            </Link>
                          ) : (
                            <span>{activity.note_title}</span>
                          )}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(activity.created_at)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
            <Button
              variant="secondary"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// Stat Card Component
interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, color }) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-600">{label}</p>
        </div>
      </div>
    </div>
  );
};
