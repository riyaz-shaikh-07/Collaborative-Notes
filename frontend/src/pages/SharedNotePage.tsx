import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileText, User, Clock, ArrowLeft, Lock } from 'lucide-react';
import { api } from '../services/api';
import { NoteWithDetails } from '../types';
import { Loading } from '../components/common';

export const SharedNotePage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [note, setNote] = useState<NoteWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    const fetchNote = async () => {
      setIsLoading(true);
      try {
        const data = await api.getSharedNote(token);
        setNote(data);
      } catch (err) {
        setError('This note is not available or the link has expired.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchNote();
  }, [token]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loading size="lg" text="Loading note..." />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Note Not Found</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sky-600 hover:text-sky-700 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-sky-600" />
              <span className="text-xl font-bold text-gray-900">CollabNotes</span>
            </div>
            <Link
              to="/login"
              className="text-sm font-medium text-sky-600 hover:text-sky-700"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Note info */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 text-yellow-800">
            <Lock className="w-4 h-4" />
            <span className="text-sm font-medium">Read-only view</span>
          </div>
          <p className="text-sm text-yellow-700 mt-1">
            This is a shared note. Sign in to create and edit your own notes.
          </p>
        </div>

        {/* Note */}
        <article className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {note.title || 'Untitled Note'}
            </h1>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <User className="w-4 h-4" />
                {note.owner_name}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {formatDate(note.updated_at)}
              </span>
            </div>
          </div>
          <div className="p-6">
            {note.content ? (
              <div className="prose prose-gray max-w-none whitespace-pre-wrap">
                {note.content}
              </div>
            ) : (
              <p className="text-gray-400 italic">This note is empty.</p>
            )}
          </div>
        </article>

        {/* CTA */}
        <div className="mt-8 text-center">
          <p className="text-gray-600 mb-4">
            Want to create your own collaborative notes?
          </p>
          <Link
            to="/register"
            className="inline-flex items-center justify-center px-6 py-3 bg-sky-600 text-white font-medium rounded-lg hover:bg-sky-700 transition-colors"
          >
            Create Free Account
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-auto">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <p className="text-center text-sm text-gray-500">
            Powered by CollabNotes - Real-time collaborative notes
          </p>
        </div>
      </footer>
    </div>
  );
};
