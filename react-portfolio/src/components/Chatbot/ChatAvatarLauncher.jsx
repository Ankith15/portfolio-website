import React from 'react';
import { ArrowRight, X } from 'lucide-react';

/**
 * ChatAvatarLauncher Component
 * Displays the transparent AI demon character peeking out from the right edge of the viewport,
 * paired with a simple clickable speech bubble invitation.
 */
export default function ChatAvatarLauncher({
  isCharacterVisible,
  isEmerging,
  isSpeechBubbleVisible,
  onOpenChat,
  onDismissBubble,
  characterImage = '/assets/ai-demon-peeking.png',
}) {
  if (!isCharacterVisible) return null;

  return (
    <aside
      className={`fixed bottom-4 right-0 z-40 flex flex-col items-end pointer-events-none select-none ${
        isEmerging ? 'animate-demon-peek' : ''
      }`}
      aria-label="AI Assistant Launcher"
    >
      {/* Speech Bubble Invitation */}
      {isSpeechBubbleVisible && (
        <div
          role="dialog"
          aria-label="Chatbot invitation"
          className="relative pointer-events-auto mb-2 mr-4 sm:mr-6 max-w-[245px] sm:max-w-[275px] bg-[#FAF7F0] text-[#12301F] rounded-2xl p-3.5 sm:p-4 shadow-xl border-2 border-[#35604A]/50 animate-bubble-pop animate-bubble-border-shine cursor-pointer hover:border-emerald-400 transition-all group"
          onClick={onOpenChat}
        >
          {/* Close button for speech bubble */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismissBubble();
            }}
            aria-label="Dismiss speech bubble"
            className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-[#12301F] text-white flex items-center justify-center hover:bg-[#2E6A47] transition-colors shadow-md text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#35604A]"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          {/* Speech Bubble Content */}
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium leading-snug">
              Do you want to hear a{' '}
              <span className="font-bold underline decoration-[#35604A] decoration-2">
                secret about Ankith?
              </span>{' '}
              🤫
            </p>

            {/* Small Green Circular Arrow Button */}
            <div
              className="flex-shrink-0 w-8 h-8 rounded-full bg-[#12301F] group-hover:bg-[#2E6A47] text-white flex items-center justify-center transition-all animate-arrow-btn shadow-md"
              aria-hidden="true"
            >
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>

          {/* Speech Bubble Tail pointing down-right toward the peeking AI demon */}
          <div
            className="absolute -bottom-2.5 right-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[11px] border-t-[#FAF7F0] drop-shadow-[0_2px_1px_rgba(0,0,0,0.08)]"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Transparent Peeking AI Demon Character */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenChat}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenChat();
          }
        }}
        aria-label="Open Ankith's AI Assistant"
        className="pointer-events-auto cursor-pointer relative group transition-transform duration-300 hover:-translate-x-1.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#35604A]/50 rounded-l-3xl"
      >
        {!isSpeechBubbleVisible && (
          <div className="absolute -top-7 right-4 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap bg-[#12301F] text-white text-xs font-semibold py-1 px-3 rounded-full shadow-lg">
            Ask me a secret 🤫
          </div>
        )}

        <div className="relative">
          <img
            src={characterImage}
            alt="AI Demon assistant peeking from the right edge"
            loading="eager"
            className="h-[180px] sm:h-[215px] md:h-[235px] w-auto object-contain select-none pointer-events-none transition-transform duration-300 animate-demon-border-shine group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              WebkitMaskImage: `url(${characterImage})`,
              maskImage: `url(${characterImage})`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
            }}
          >
            <div className="w-[55%] h-[140%] -top-[20%] relative animate-demon-light-sweep" />
          </div>
        </div>
      </div>
    </aside>
  );
}
