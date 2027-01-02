import React from "react";
import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { cn } from "../../lib/utils";

// Whether the browser counts an element's focus as keyboard focus, the kind it draws a
// focus ring for. A browser without :focus-visible keeps the old behaviour: any focus counts.
const isKeyboardFocus = (element) => {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
};

/**
 * A link that reveals a screenshot on hover, tilting slightly toward the
 * cursor. `url` may be omitted for a project with no live site — the preview
 * still opens, the trigger just doesn't navigate.
 */
export const LinkPreview = ({
  children,
  url,
  download,
  imageSrc,
  className,
  width = 200,
  height = 125,
  disabled = false,
  newTab = false,
}) => {
  const [isOpen, setOpen] = React.useState(false);

  const springConfig = { stiffness: 100, damping: 15 };
  const x = useMotionValue(0);
  const translateX = useSpring(x, springConfig);

  const handleMouseMove = (event) => {
    const targetRect = event.target.getBoundingClientRect();
    const eventOffsetX = event.clientX - targetRect.left;
    const offsetFromCenter = (eventOffsetX - targetRect.width / 2) / 2; // Reduce the effect to make it subtle
    x.set(offsetFromCenter);
  };

  return (
    <>
      {/* Warm the cache so the card isn't empty on first hover. */}
      <div className="hidden">
        <img src={imageSrc} width={width} height={height} alt="" />
      </div>
      <HoverCardPrimitive.Root
        openDelay={50}
        closeDelay={100}
        onOpenChange={(open) => {
          if (!disabled) setOpen(open);
        }}>
        <HoverCardPrimitive.Trigger
          onMouseMove={disabled ? undefined : handleMouseMove}
          // The card opens on focus, for keyboard users. A tap focuses the link as well, and
          // the card would still be showing when the visitor came back from the page the tap
          // opened, so a focus from a tap or a click leaves it to hover.
          onFocus={(event) => {
            if (!isKeyboardFocus(event.currentTarget)) event.preventDefault();
          }}
          // text-current inherits the buffer's colour: nothing in the app ever sets a
          // `dark` class, so a dark: variant would leave this black on a black terminal.
          className={cn("text-current", className)}
          // pointerEvents below is what disables the trigger — keeping the href means
          // the link stays focusable while the text is still scrambling in.
          href={url || undefined}
          target={newTab ? "_blank" : undefined}
          rel={newTab ? "noopener noreferrer" : undefined}
          download={download}
          style={disabled ? { pointerEvents: 'none' } : undefined}>
          {children}
        </HoverCardPrimitive.Trigger>

        <HoverCardPrimitive.Content
          // link-preview-card lets the pointer pass through the card: see index.css.
          className="link-preview-card [transform-origin:var(--radix-hover-card-content-transform-origin)]"
          side="top"
          align="center"
          sideOffset={10}>
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.6 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                  },
                }}
                exit={{ opacity: 0, y: 20, scale: 0.6 }}
                className="shadow-xl rounded-xl"
                style={{
                  x: translateX,
                }}>
                <div
                  className="block p-1 bg-gray-900 border-2 border-cyan-500/50 shadow rounded-xl"
                  style={{ fontSize: 0 }}>
                  {/* object-cover: the screenshots are ~2:1, the card is 1.6:1. */}
                  <img
                    src={imageSrc}
                    width={width}
                    height={height}
                    className="rounded-lg object-cover"
                    alt="" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </HoverCardPrimitive.Content>
      </HoverCardPrimitive.Root>
    </>
  );
};
