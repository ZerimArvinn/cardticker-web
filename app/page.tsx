"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

export default function Home() {
  const words = ["Trade", "Buy", "Sell", "Collect"];
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [fadeState, setFadeState] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFadeState(false); // Start fade out

      setTimeout(() => {
        setCurrentWordIndex((prev) => (prev + 1) % words.length);
        setFadeState(true); // Fade in new word
      }, 500); // Wait for fade out to complete
    }, 3000); // Change word every 3 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-950 relative overflow-hidden">
      {/* Holographic card effect background */}
      <div className="absolute inset-0 opacity-30 dark:opacity-20" style={{
        background: `
          radial-gradient(circle at 20% 50%, rgba(255, 200, 100, 0.3) 0%, transparent 50%),
          radial-gradient(circle at 80% 80%, rgba(255, 100, 150, 0.3) 0%, transparent 50%),
          radial-gradient(circle at 40% 20%, rgba(150, 200, 255, 0.3) 0%, transparent 50%),
          linear-gradient(135deg, rgba(255, 215, 0, 0.1) 0%, rgba(255, 100, 100, 0.1) 100%)
        `
      }}></div>

      {/* Subtle texture overlay */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: `repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 0, 0, 0.03) 2px,
          rgba(0, 0, 0, 0.03) 4px
        )`
      }}></div>

      <main className="flex flex-col items-center justify-center px-6 py-16 text-center relative z-10">
        <div className="mb-8">
          <h1 className="text-6xl font-bold text-gray-900 dark:text-white mb-4">
            CardTicker{" "}
            <span
              className={`inline-block min-w-[200px] text-left transition-opacity duration-500 ease-in-out bg-gradient-to-r from-orange-600 to-red-600 dark:from-orange-400 dark:to-red-400 bg-clip-text text-transparent ${
                fadeState ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {words[currentWordIndex]}
            </span>
          </h1>
          <p className="text-xl text-gray-700 dark:text-gray-300 max-w-2xl">
            Share your Pokémon card trades and get AI-powered fairness scores on proposals
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-12">
          <Link
            href="/t/new"
            className="px-8 py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg font-semibold text-lg hover:from-orange-700 hover:to-red-700 transition-all shadow-lg hover:shadow-xl"
          >
            Create Trade Post
          </Link>
          <a
            href="#how-it-works"
            className="px-8 py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg font-semibold text-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-lg border-2 border-orange-200 dark:border-gray-700"
          >
            How It Works
          </a>
        </div>

        <div id="how-it-works" className="max-w-4xl mt-16">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border-t-4 border-orange-500 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📝</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                1. Create Trade
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                List the cards you have and the cards you want. Get a shareable link.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border-t-4 border-red-500 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">🔗</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                2. Share Link
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Share your trade link with potential trading partners.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border-t-4 border-amber-500 hover:shadow-xl transition-shadow">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                3. Get Scores
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Proposals are scored on fairness, liquidity, and volatility.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
