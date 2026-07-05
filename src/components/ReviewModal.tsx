import React, { useState, useEffect } from 'react';
import { AppItem, ReviewItem } from '../types';
import { db } from '../lib/firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { X, Star, MessageSquare, ShieldAlert, Loader2 } from 'lucide-react';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null, // Custom implementation matches structure safely
      email: null,
      emailVerified: null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ReviewModalProps {
  app: AppItem;
  currentUser: any; // From Auth state
  onClose: () => void;
}

export default function ReviewModal({ app, currentUser, onClose }: ReviewModalProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  
  // Form states
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [userHasExistingReview, setUserHasExistingReview] = useState(false);
  const [existingUserRating, setExistingUserRating] = useState<number>(0);

  // Deletion confirmation states
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState<string>('');
  const [expectedCode, setExpectedCode] = useState<string>('');

  const reviewsCollectionPath = `apps/${app.id}/reviews`;

  // 1. Subscribe to reviews in real-time
  useEffect(() => {
    setLoadingReviews(true);
    const q = query(
      collection(db, 'apps', app.id, 'reviews'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedReviews: ReviewItem[] = [];
        let hasReview = false;
        let existingRating = 0;

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const review: ReviewItem = {
            id: docSnap.id,
            appId: app.id,
            userId: data.userId || '',
            userEmail: data.userEmail || '',
            userName: data.userName || 'Anonymous',
            rating: data.rating || 5,
            comment: data.comment || '',
            createdAt: data.createdAt || Date.now(),
          };
          fetchedReviews.push(review);

          if (currentUser && (data.userId === currentUser.uid || data.userEmail === currentUser.email)) {
            hasReview = true;
            existingRating = data.rating || 5;
            // Set fields so they can edit
            setComment(data.comment || '');
            setRating(data.rating || 5);
          }
        });

        setReviews(fetchedReviews);
        setUserHasExistingReview(hasReview);
        setExistingUserRating(existingRating);
        setLoadingReviews(false);
      },
      (err) => {
        setLoadingReviews(false);
        handleFirestoreError(err, OperationType.LIST, reviewsCollectionPath);
      }
    );

    return () => unsubscribe();
  }, [app.id, currentUser]);

  // 2. Submit / Save review
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return setError('You must be logged in to leave a review.');
    if (!comment.trim()) return setError('Please enter a review comment.');
    if (comment.trim().length > 300) return setError('Review must be 300 characters or less.');

    setIsSubmitting(true);
    setError('');

    try {
      const userDocId = currentUser.uid || currentUser.email.replace(/[.@]/g, '_');
      const reviewDocRef = doc(db, 'apps', app.id, 'reviews', userDocId);
      
      const newReviewData = {
        userId: currentUser.uid || '',
        userEmail: currentUser.email,
        userName: currentUser.name || currentUser.email.split('@')[0],
        rating: rating,
        comment: comment.trim(),
        createdAt: Date.now()
      };

      // 1. Save review to subcollection
      await setDoc(reviewDocRef, newReviewData);

      // 2. Calculate and update parent app rating aggregate stats
      const appDocRef = doc(db, 'apps', app.id);
      const appSnap = await getDoc(appDocRef);
      
      let currentSum = 0;
      let currentCount = 0;

      if (appSnap.exists()) {
        const appData = appSnap.data();
        currentSum = appData.ratingSum || 0;
        currentCount = appData.ratingCount || 0;
      }

      let updatedSum = currentSum;
      let updatedCount = currentCount;

      if (userHasExistingReview) {
        // Just adjust difference
        const diff = rating - existingUserRating;
        updatedSum += diff;
      } else {
        // Add new
        updatedSum += rating;
        updatedCount += 1;
      }

      const updatedAverage = updatedCount > 0 ? Math.round((updatedSum / updatedCount) * 10) / 10 : 0;

      await updateDoc(appDocRef, {
        ratingSum: updatedSum,
        ratingCount: updatedCount,
        averageRating: updatedAverage
      });

      // Clear input state if not updating, or just let onSnapshot update
      setError('');
    } catch (err: any) {
      console.error(err);
      setError('Failed to submit review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Delete review
  const handleDeleteReview = async (reviewId: string, reviewRating: number) => {
    if (!currentUser) return setError('You must be logged in to delete a review.');
    
    setError('');
    try {
      const reviewDocRef = doc(db, 'apps', app.id, 'reviews', reviewId);
      await deleteDoc(reviewDocRef);

      // Calculate and update parent app rating aggregate stats
      const appDocRef = doc(db, 'apps', app.id);
      const appSnap = await getDoc(appDocRef);
      
      let currentSum = 0;
      let currentCount = 0;

      if (appSnap.exists()) {
        const appData = appSnap.data();
        currentSum = appData.ratingSum || 0;
        currentCount = appData.ratingCount || 0;
      }

      const updatedSum = Math.max(0, currentSum - reviewRating);
      const updatedCount = Math.max(0, currentCount - 1);
      const updatedAverage = updatedCount > 0 ? Math.round((updatedSum / updatedCount) * 10) / 10 : 0;

      await updateDoc(appDocRef, {
        ratingSum: updatedSum,
        ratingCount: updatedCount,
        averageRating: updatedAverage
      });

      // Clear local states if the deleted review belonged to the logged in user
      const userDocId = currentUser.uid || currentUser.email.replace(/[.@]/g, '_');
      if (reviewId === userDocId) {
        setComment('');
        setRating(5);
        setUserHasExistingReview(false);
        setExistingUserRating(0);
      }

      setDeletingReviewId(null);
      setConfirmCode('');
      setExpectedCode('');
    } catch (err: any) {
      console.error(err);
      setError('Failed to delete review. Please try again.');
    }
  };

  return (
    <div id="review-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl border border-slate-150 flex flex-col max-h-[85vh] animate-fade-in">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">Reviews & Ratings</h2>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{app.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Panel Scrollable */}
        <div className="overflow-y-auto pr-1 py-4 space-y-6 flex-1 text-slate-700">
          
          {/* App Overview Ratings Row */}
          <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Average Rating</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-4xl font-black text-slate-800 leading-none">
                  {app.averageRating || '0.0'}
                </span>
                <span className="text-xs font-bold text-slate-400">/ 5.0</span>
              </div>
              <div className="flex items-center gap-1 mt-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4.5 w-4.5 ${
                      star <= Math.round(app.averageRating || 0)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
                <span className="text-xs text-slate-500 font-semibold ml-1.5">
                  ({app.ratingCount || 0} {app.ratingCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Ecosystem Traffic</span>
              <p className="text-2xl font-black text-indigo-600 leading-none mt-1">
                {app.viewCount || 0}
              </p>
              <p className="text-[10px] font-bold text-slate-400 mt-1">Total App Launches</p>
            </div>
          </div>

          {/* Leave a Review Section */}
          {currentUser ? (
            <form onSubmit={handleSubmitReview} className="border border-indigo-100 bg-indigo-50/20 rounded-xl p-4 space-y-3.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <span>{userHasExistingReview ? '✏️ Edit Your Review' : '⭐ Write a Review'}</span>
              </h3>

              {error && (
                <div className="rounded-lg bg-red-50 p-2.5 text-xs font-bold text-red-600 border border-red-100 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Stars Selection */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Your Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(null)}
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= (hoveredRating ?? rating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-black text-amber-600 uppercase ml-2">
                  {rating === 1 ? 'Terrible' : rating === 2 ? 'Poor' : rating === 3 ? 'Average' : rating === 4 ? 'Good' : 'Excellent!'}
                </span>
              </div>

              {/* Text Input */}
              <div>
                <textarea
                  required
                  rows={2}
                  maxLength={300}
                  placeholder="Share your experience using this application..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none resize-none"
                />
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-slate-400">Logged in as {currentUser.email}</span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {comment.length}/300 chars
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>{userHasExistingReview ? 'Update Review' : 'Post Review'}</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-4 px-6 border border-dashed border-slate-200 bg-slate-50 rounded-xl">
              <p className="text-xs font-semibold text-slate-500">Want to leave a review?</p>
              <p className="text-[10px] text-slate-400 mt-1">Authenticate via the console to provide ratings and submit feedback.</p>
            </div>
          )}

          {/* List of Reviews */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              Community Reviews ({reviews.length})
            </h3>

            {loadingReviews ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                <p className="text-xs font-medium text-slate-400 mt-2">Loading reviews...</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-xs font-semibold text-slate-400">No reviews yet</p>
                <p className="text-[10px] text-slate-400 mt-1">Be the first to share your feedback about this app!</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {reviews.map((rev) => {
                  const initial = rev.userName.charAt(0).toUpperCase();
                  const dateString = new Date(rev.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  });
                  const canDelete = currentUser && (
                    currentUser.role === 'admin' || 
                    currentUser.uid === rev.userId || 
                    currentUser.email === rev.userEmail
                  );

                  return (
                    <div key={rev.id} className="bg-white border border-slate-100 rounded-xl p-3.5 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          {/* Avatar */}
                          <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-black text-slate-600">
                            {initial}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 leading-none">
                              {rev.userName}
                              {currentUser && (currentUser.uid === rev.userId || currentUser.email === rev.userEmail) && (
                                <span className="ml-1.5 text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md font-bold">You</span>
                              )}
                            </p>
                            <span className="text-[9px] text-slate-400 font-bold">{dateString}</span>
                          </div>
                        </div>

                        {/* Stars and Delete Action */}
                        <div className="flex items-center gap-2.5">
                          {canDelete && deletingReviewId !== rev.id && (
                            <button
                              onClick={() => {
                                const code = Math.floor(10 + Math.random() * 90).toString();
                                setDeletingReviewId(rev.id);
                                setExpectedCode(code);
                                setConfirmCode('');
                              }}
                              className="text-[10px] font-black uppercase text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-all cursor-pointer"
                              title="Delete this review"
                            >
                              Delete
                            </button>
                          )}
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed font-medium pl-9">
                        {rev.comment}
                      </p>

                      {deletingReviewId === rev.id && (
                        <div className="mt-2.5 pl-9 pr-2 py-2 bg-red-50 border border-red-100/60 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fade-in">
                          <div className="text-[10px] font-bold text-red-900 uppercase tracking-wider">
                            Enter code <span className="font-black bg-red-200 px-1.5 py-0.5 rounded text-red-950 font-mono text-xs">{expectedCode}</span> to confirm deletion:
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-auto">
                            <input
                              type="text"
                              maxLength={2}
                              value={confirmCode}
                              onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
                              className="w-10 text-center text-xs font-mono font-bold rounded-md border border-red-200 bg-white px-1 py-1 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                              placeholder="00"
                              autoFocus
                            />
                            <button
                              onClick={() => handleDeleteReview(rev.id, rev.rating)}
                              disabled={confirmCode !== expectedCode}
                              className="bg-red-600 hover:bg-red-700 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-md px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => {
                                setDeletingReviewId(null);
                                setConfirmCode('');
                                setExpectedCode('');
                              }}
                              className="text-slate-400 hover:text-slate-600 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 pt-3 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-600 transition-colors cursor-pointer"
          >
            Close Dialog
          </button>
        </div>

      </div>
    </div>
  );
}
