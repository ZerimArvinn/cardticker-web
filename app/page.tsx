"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPenToSquare, faMobileScreen, faChartLine } from "@fortawesome/free-solid-svg-icons";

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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50 relative overflow-hidden">
      {/* Subtle gradient orbs */}
      <div className="absolute top-20 left-10 w-96 h-96 bg-orange-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-40 right-10 w-96 h-96 bg-red-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-20 left-1/2 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

      <main className="flex flex-col items-center justify-center px-6 py-16 text-center relative z-10">
        <div className="mb-8">
          <h1 className="text-6xl font-bold text-gray-900 mb-4">
            CardTicker{" "}
            <span
              className={`inline-block min-w-[200px] text-left transition-opacity duration-500 ease-in-out bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent ${
                fadeState ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {words[currentWordIndex]}
            </span>
          </h1>
          <p className="text-xl text-gray-700 max-w-2xl">
            Share your Pokémon card trades and get AI-powered fairness scores on proposals
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-12">
          <Link
            href="/feed"
            className="px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg font-semibold text-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-lg hover:shadow-xl hover:scale-105"
          >
            Browse Feed
          </Link>
          <Link
            href="/t/new"
            className="px-8 py-4 bg-white text-gray-900 rounded-lg font-semibold text-lg hover:bg-gray-50 transition-all shadow-lg border-2 border-gray-200 hover:border-orange-300"
          >
            Create Listing
          </Link>
        </div>

        <div id="how-it-works" className="max-w-5xl mt-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">
            How It Works
          </h2>
          <div className="relative">
            {/* Progress Line - Hidden on mobile, visible on desktop */}
            <div className="hidden md:block absolute top-20 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-red-400 to-pink-400 opacity-20" style={{ width: 'calc(100% - 120px)', left: '60px' }}></div>

            <div className="grid md:grid-cols-3 gap-8 relative">
              {/* Step 1 */}
              <div
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 hover:scale-105 cursor-pointer"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <FontAwesomeIcon icon={faPenToSquare} className="text-5xl mb-4 text-orange-500" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  1. Create Listing
                </h3>
                <p className="text-gray-600">
                  List cards you're offering and what you want. Choose to trade, buy, or sell.
                </p>
              </div>

              {/* Step 2 */}
              <div
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 hover:scale-105 cursor-pointer"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <FontAwesomeIcon icon={faMobileScreen} className="text-5xl mb-4 text-orange-500" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  2. Browse Feed
                </h3>
                <p className="text-gray-600">
                  Discover trades in a TikTok-style vertical feed. Swipe to explore.
                </p>
              </div>

              {/* Step 3 */}
              <div
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-200 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 hover:scale-105 cursor-pointer"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <FontAwesomeIcon icon={faChartLine} className="text-5xl mb-4 text-orange-500" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  3. Get AI Scores
                </h3>
                <p className="text-gray-600">
                  Proposals are scored on fairness, liquidity, and volatility by AI.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
