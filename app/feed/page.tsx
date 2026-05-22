"use client";

import { useEffect, useState, useRef } from "react";
import { getFeed } from "@/lib/api";
import type { FeedPost } from "@/lib/types";
import { FeedCard } from "@/components/FeedCard";
import { useAuth } from "@/contexts/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCakeCandles } from "@fortawesome/free-solid-svg-icons";

export default function FeedPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number>(0);
  const touchEndY = useRef<number>(0);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const isScrolling = useRef<boolean>(false);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
  const touchStartTime = useRef<number>(0);
  const isSwiping = useRef<boolean>(false);
  const touchStartElement = useRef<HTMLElement | null>(null);
  const isScrollingContent = useRef<boolean>(false);
  const lastScrollTop = useRef<number>(0);
  const headerHidden = useRef<boolean>(false);
  const lastTouchY = useRef<number>(0);
  const swipeDirection = useRef<'up' | 'down' | null>(null);
  const accumulatedDelta = useRef<number>(0);
  const headerAccumulatedDelta = useRef<number>(0); // Separate delta for header control
  const headerDebounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const headerStateCommitted = useRef<boolean>(false); // Track if header state was intentionally set

  // Clean up header class when leaving feed
  useEffect(() => {
    return () => {
      document.body.classList.remove('hide-header');
    };
  }, []);

  // Load initial feed data
  useEffect(() => {
    async function loadFeed() {
      try {
        setLoading(true);
        const data = await getFeed(undefined, 20, 0);
        // Filter out user's own listings
        const filteredPosts = user?.sub
          ? data.posts.filter(post => post.creator_user_id !== user.sub)
          : data.posts;
        setPosts(filteredPosts);
        setHasMore(data.posts.length === 20); // If we got 20, there might be more
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load feed");
      } finally {
        setLoading(false);
      }
    }
    loadFeed();
  }, [user]);

  // Load more posts
  const loadMorePosts = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const data = await getFeed(undefined, 20, posts.length);

      if (data.posts.length === 0) {
        setHasMore(false);
      } else {
        // Filter out any duplicates AND user's own listings before adding new posts
        setPosts(prev => {
          const existingIds = new Set(prev.map(p => p.post_id));
          const newPosts = data.posts.filter(p =>
            !existingIds.has(p.post_id) &&
            (!user?.sub || p.creator_user_id !== user.sub)
          );
          return [...prev, ...newPosts];
        });
        setHasMore(data.posts.length === 20);
      }
    } catch (err) {
      console.error("Failed to load more posts:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Detect when user is near the end and load more
  useEffect(() => {
    if (currentIndex >= posts.length - 3 && hasMore && !loadingMore) {
      loadMorePosts();
    }
  }, [currentIndex, posts.length, hasMore, loadingMore]);

  // Handle touch start
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchStartX.current = e.touches[0].clientX;
    lastTouchY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
    isSwiping.current = false;
    isScrollingContent.current = false;
    swipeDirection.current = null;
    headerAccumulatedDelta.current = 0; // Reset header delta on new touch

    // Check if touch started on a scrollable element
    const target = e.target as HTMLElement;
    touchStartElement.current = target;

    // Find if the touch is inside a scrollable container
    let element: HTMLElement | null = target;
    while (element && element !== e.currentTarget) {
      const overflowY = window.getComputedStyle(element).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll') {
        // Check if the element actually has scrollable content
        if (element.scrollHeight > element.clientHeight) {
          isScrollingContent.current = true;
          break;
        }
      }
      element = element.parentElement;
    }
  };

  // Handle touch move
  const handleTouchMove = (e: React.TouchEvent) => {
    const currentY = e.touches[0].clientY;
    touchEndY.current = currentY;
    touchEndX.current = e.touches[0].clientX;

    // Calculate delta for this move
    const deltaY = currentY - lastTouchY.current;

    // Accumulate header delta separately from scroll delta
    headerAccumulatedDelta.current += deltaY;

    // Clear any pending debounce
    if (headerDebounceTimeout.current) {
      clearTimeout(headerDebounceTimeout.current);
    }

    // Only control header if NOT scrolling within content (like expanded post details)
    if (!isScrollingContent.current) {
      // Check accumulated delta for direction (need 80px total movement)
      if (Math.abs(headerAccumulatedDelta.current) > 80) {
        if (headerAccumulatedDelta.current > 0) {
          // Swiping down - show header IMMEDIATELY and LOCK it
          swipeDirection.current = 'down';
          if (headerHidden.current) {
            document.body.classList.remove('hide-header');
            if (containerRef.current) {
              containerRef.current.setAttribute('data-header-visible', 'true');
            }
            headerHidden.current = false;
            headerStateCommitted.current = true; // Lock the state
          }
          // Reset header delta after triggering
          headerAccumulatedDelta.current = 0;
        } else if (headerAccumulatedDelta.current < 0) {
          // Swiping up - hide header IMMEDIATELY and LOCK it
          swipeDirection.current = 'up';
          if (!headerHidden.current) {
            document.body.classList.add('hide-header');
            if (containerRef.current) {
              containerRef.current.setAttribute('data-header-visible', 'false');
            }
            headerHidden.current = true;
            headerStateCommitted.current = true; // Lock the state
          }
          // Reset header delta after triggering
          headerAccumulatedDelta.current = 0;
        }
      }
    }

    lastTouchY.current = currentY;

    // Detect if user is swiping (not just tapping/scrolling within content)
    const moveDistanceY = Math.abs(touchStartY.current - touchEndY.current);
    const moveDistanceX = Math.abs(touchStartX.current - touchEndX.current);

    if (moveDistanceY > 20 || moveDistanceX > 20) {
      isSwiping.current = true;
    }
  };

  // Handle touch end (swipe detection)
  const handleTouchEnd = () => {
    // Reset header state commitment after a delay - prevents flickering
    setTimeout(() => {
      headerStateCommitted.current = false;
    }, 300);

    // Don't trigger card navigation if user was scrolling within content
    if (isScrollingContent.current) {
      isSwiping.current = false;
      isScrollingContent.current = false;
      return;
    }

    const swipeDistanceY = touchStartY.current - touchEndY.current;
    const swipeDistanceX = Math.abs(touchStartX.current - touchEndX.current);
    const touchDuration = Date.now() - touchStartTime.current;
    const minSwipeDistance = 180; // INCREASED - need more deliberate swipe!

    // Only trigger swipe if:
    // 1. Vertical distance is significant (> 180px) - MUCH MORE DELIBERATE
    // 2. It's more vertical than horizontal (to avoid triggering on taps)
    // 3. The touch duration is short enough to be a swipe (< 350ms) - FASTER swipe required
    // 4. User was actually swiping, not just tapping
    const isVerticalSwipe = Math.abs(swipeDistanceY) > swipeDistanceX * 2.5; // Must be clearly vertical
    const isQuickEnough = touchDuration < 350; // Must be a quick, deliberate swipe

    let navigated = false;

    if (Math.abs(swipeDistanceY) > minSwipeDistance && isVerticalSwipe && isQuickEnough && isSwiping.current) {
      if (swipeDistanceY > 0 && currentIndex < posts.length - 1) {
        // Swipe up - next post
        setCurrentIndex(currentIndex + 1);
        setExpandedPostId(null);
        navigated = true;
      } else if (swipeDistanceY < 0 && currentIndex > 0) {
        // Swipe down - previous post
        setCurrentIndex(currentIndex - 1);
        setExpandedPostId(null);
        navigated = true;
      }
    }

    // If we didn't navigate (slow swipe or not enough distance), snap back to current card
    if (!navigated && containerRef.current && isSwiping.current) {
      const container = containerRef.current;
      const cardHeight = container.clientHeight;
      const targetScrollTop = currentIndex * cardHeight;

      container.scrollTo({
        top: targetScrollTop,
        behavior: 'smooth'
      });
    }

    isSwiping.current = false;
    isScrollingContent.current = false;
  };

  // Handle scroll (for desktop mouse wheel)
  const handleScroll = () => {
    if (!containerRef.current) return;

    // DON'T update header visibility during programmatic scrolling (card navigation)
    // DON'T update header if user has committed a state via touch gestures
    // Only update header during manual scrolling (mouse wheel on desktop)
    const currentScrollTop = containerRef.current.scrollTop;
    const scrollDelta = currentScrollTop - lastScrollTop.current;

    // Only handle header visibility if:
    // 1. NOT currently swiping/navigating
    // 2. NOT during programmatic scroll
    // 3. User hasn't committed a header state via touch
    if (!isSwiping.current && !isScrolling.current && !headerStateCommitted.current) {
      // Accumulate scroll delta
      accumulatedDelta.current += scrollDelta;

      // Need 50px accumulated scroll to trigger (prevents jitter)
      if (Math.abs(accumulatedDelta.current) > 50) {
        const scrollingDown = accumulatedDelta.current > 0;

        // Hide header when scrolling down
        if (scrollingDown && !headerHidden.current && currentScrollTop > 20) {
          document.body.classList.add('hide-header');
          if (containerRef.current) {
            containerRef.current.setAttribute('data-header-visible', 'false');
          }
          headerHidden.current = true;
        }
        // Show header when scrolling up
        else if (!scrollingDown && headerHidden.current) {
          document.body.classList.remove('hide-header');
          if (containerRef.current) {
            containerRef.current.setAttribute('data-header-visible', 'true');
          }
          headerHidden.current = false;
        }

        // Reset accumulated delta after triggering
        accumulatedDelta.current = 0;
      }
    }

    lastScrollTop.current = currentScrollTop;

    if (isScrolling.current) return;

    // Clear existing timeout
    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current);
    }

    // Set timeout to detect when scrolling stops
    scrollTimeout.current = setTimeout(() => {
      if (!containerRef.current) return;

      // Find which card is most visible
      const container = containerRef.current;
      const scrollTop = container.scrollTop;
      const cardHeight = container.clientHeight;
      const newIndex = Math.round(scrollTop / cardHeight);

      if (newIndex !== currentIndex && newIndex >= 0 && newIndex < posts.length) {
        setCurrentIndex(newIndex);
        setExpandedPostId(null); // Collapse when scrolling
      }
    }, 150); // Wait 150ms after scroll stops
  };

  // Scroll to current post when index changes
  useEffect(() => {
    if (containerRef.current) {
      isScrolling.current = true;
      const cards = containerRef.current.children;
      if (cards[currentIndex]) {
        cards[currentIndex].scrollIntoView({ behavior: "smooth", block: "start" });
      }
      // Reset scrolling flag after animation
      setTimeout(() => {
        isScrolling.current = false;
      }, 500);
    }
  }, [currentIndex]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading feed...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No posts in feed yet</p>
          <a
            href="/t/new"
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 inline-block"
          >
            Create First Post
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-header-visible="true"
      className="fixed inset-0 overflow-y-scroll snap-y snap-mandatory bg-black"
      style={{ scrollSnapType: 'y mandatory' }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onScroll={handleScroll}
    >
      {posts.map((post, index) => (
        <div key={post.post_id} className="h-full snap-start snap-always flex items-center justify-center md:p-4">
          <FeedCard
            post={post}
            isExpanded={expandedPostId === post.post_id}
            onToggleExpand={() => {
              setExpandedPostId(expandedPostId === post.post_id ? null : post.post_id);
            }}
            isActive={index === currentIndex}
            currentUserId={user?.sub}
            index={index}
            currentIndex={currentIndex}
          />
        </div>
      ))}

      {/* Loading More Indicator */}
      {loadingMore && (
        <div className="h-full snap-start flex items-center justify-center p-4">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-orange-200 border-t-orange-600 mb-4"></div>
            <p className="text-gray-600 font-medium">Loading more posts...</p>
          </div>
        </div>
      )}

      {/* End of Feed Indicator */}
      {!hasMore && posts.length > 0 && (
        <div className="h-full snap-start flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <FontAwesomeIcon icon={faCakeCandles} className="text-2xl mb-2 text-orange-500" />
            <p className="text-gray-700 font-semibold mb-2">You've reached the end!</p>
            <p className="text-gray-500 text-sm mb-4">No more posts to show right now.</p>
            <a
              href="/t/new"
              className="inline-block px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold rounded-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-lg hover:shadow-xl"
            >
              Create a Post
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

