import React, { useState, useEffect } from 'react';
import ChatAvatarLauncher from './ChatAvatarLauncher';
import ChatPanel from './ChatPanel';
import aiDemonImg from '../../assets/ai-demon-peeking.png';
import aiDemonAvatarImg from '../../assets/ai-demon-avatar.png';
import './chatbot.css';

const SESSION_STORAGE_BUBBLE_DISMISSED_KEY = 'portfolio_chat_bubble_dismissed';

export default function Chatbot({ onOpenEvalDashboard }) {
  // Entrance states:
  // - hidden initially
  // - emerging (playing pop-up animation from bottom edge after ~1.5s delay)
  // - visible (stationary once pop-up animation finishes)
  const [characterState, setCharacterState] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'visible';
    }
    return 'hidden';
  });

  const [isSpeechBubbleVisible, setIsSpeechBubbleVisible] = useState(() => {
    if (typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isBubbleDismissed = sessionStorage.getItem(SESSION_STORAGE_BUBBLE_DISMISSED_KEY) === 'true';
      return prefersReducedMotion && !isBubbleDismissed;
    }
    return false;
  });

  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Check if speech bubble was already dismissed in this session
    const isBubbleDismissed =
      typeof window !== 'undefined' &&
      sessionStorage.getItem(SESSION_STORAGE_BUBBLE_DISMISSED_KEY) === 'true';

    if (prefersReducedMotion) {
      return;
    }

    let bubbleTimer = null;
    let stationaryTimer = null;

    // 1. Wait approximately 1.5 seconds after page load without blocking page
    const emergeTimer = setTimeout(() => {
      setCharacterState('emerging');

      // 2. The speech bubble should appear shortly after character begins entering the screen (~600ms)
      bubbleTimer = setTimeout(() => {
        if (!isBubbleDismissed) {
          setIsSpeechBubbleVisible(true);
        }
      }, 600);

      // 3. Mark character as stationary once entrance animation finishes (~850ms)
      stationaryTimer = setTimeout(() => {
        setCharacterState('visible');
      }, 850);
    }, 1500);

    return () => {
      clearTimeout(emergeTimer);
      if (bubbleTimer) clearTimeout(bubbleTimer);
      if (stationaryTimer) clearTimeout(stationaryTimer);
    };
  }, []);

  // When visitor clicks character or speech bubble to open chat
  const handleOpenChat = () => {
    setIsSpeechBubbleVisible(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_STORAGE_BUBBLE_DISMISSED_KEY, 'true');
    }
    setIsChatOpen(true);
  };

  // When visitor dismisses only the speech bubble
  const handleDismissBubble = () => {
    setIsSpeechBubbleVisible(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_STORAGE_BUBBLE_DISMISSED_KEY, 'true');
    }
  };

  // When visitor closes chat panel
  const handleCloseChat = () => {
    setIsChatOpen(false);
  };

  const isCharacterRendered = characterState !== 'hidden';
  const isCharacterEmerging = characterState === 'emerging';

  return (
    <>
      {/* 
        The cartoon character launcher:
        - Emerges from bottom edge after 1.5s
        - Stationary and clickable when chat is closed
        - Reappears seamlessly when chat is closed
      */}
      {!isChatOpen && isCharacterRendered && (
        <ChatAvatarLauncher
          isCharacterVisible={true}
          isEmerging={isCharacterEmerging}
          isSpeechBubbleVisible={isSpeechBubbleVisible}
          onOpenChat={handleOpenChat}
          onDismissBubble={handleDismissBubble}
          characterImage={aiDemonImg}
        />
      )}

      {/* Floating Chat Interface Panel */}
      <ChatPanel
        isOpen={isChatOpen}
        onClose={handleCloseChat}
        onOpenEvalDashboard={onOpenEvalDashboard}
        avatarImage={aiDemonAvatarImg}
      />
    </>
  );
}
