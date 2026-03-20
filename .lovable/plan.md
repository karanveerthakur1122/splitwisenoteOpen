
# Performance, Smoothness, and Real-time Sync Improvements

## Summary
Optimize the app for extreme responsiveness, smoother animations, cleaner UI transitions, and robust real-time synchronization of all notes.

---

## 1. Fix Real-time Sync for All Note Changes

**Problem**: `useRealtimeNotesList` only listens to `notes` table changes. Collaborator additions, expense changes, and note updates from other users may not trigger UI refreshes reliably. The `refetch` function re-fetches the entire note list on every single change, which is inefficient.

**Changes in `src/hooks/useRealtimeNote.ts`**:
- Add listeners for `note_collaborators` table changes alongside `notes`
- Debounce the `onNotesChange` callback (300ms) to avoid rapid-fire refetches when multiple changes arrive simultaneously

**Changes in `src/hooks/useNotes.ts`**:
- Apply incoming realtime payloads directly to state (optimistic merge) instead of full refetch for UPDATE events
- Only do full refetch for INSERT/DELETE events
- Add the `note_collaborators` table to the realtime subscription

## 2. Optimize NoteGrid Rendering Performance

**Problem**: `layoutId` on every note card + `AnimatePresence mode="popLayout"` causes expensive layout recalculations on every note list change. The masonry `columns` CSS with `space-y-4` causes layout shifts.

**Changes in `src/components/NoteGrid.tsx`**:
- Remove `layoutId` from individual note motion divs (expensive layout animations on every change)
- Replace `mode="popLayout"` with `mode="sync"` on AnimatePresence for faster exit/enter
- Simplify `containerVariants` stagger to only run on initial mount (not every re-render)
- Add `layout={false}` to prevent Framer Motion layout measurements

## 3. Reduce GlassCard Animation Overhead

**Problem**: Every card runs spring-based tilt tracking with `useSpring` + `useTransform` even when not hovered, creating many active motion value subscriptions.

**Changes in `src/components/GlassCard.tsx`**:
- Only attach pointer move listener when hovered (skip expensive calculations when idle)
- Use CSS `transform` transitions instead of `useSpring` for the initial appear animation (remove `initial`/`animate` from motion.div, use CSS `@starting-style` or simple fade)
- Reduce staggered delay cap from 0.5s to 0.3s

## 4. Smoother Dialog and Sheet Transitions

**Changes in `src/components/NoteEditorDialog.tsx`**:
- Add `transition: { type: "spring", stiffness: 350, damping: 30 }}` to DialogContent wrapper for smoother open/close
- Remove unused `noteColorTint` map (color picker was removed but tint logic remains)

**Changes in `src/components/CollaboratorManager.tsx`**:
- Add enter/exit animation to the sheet content

## 5. Smoother Edge Swipe Drawer

**Changes in `src/components/EdgeSwipeDrawer.tsx`**:
- Increase `dragElastic` from 0.08 to 0.12 for more fluid feel
- Add `transition` prop to overlay for smoother fade
- Use `useSpring` for drawerX instead of raw `useMotionValue` for natural deceleration

## 6. Optimize CSS Transitions

**Changes in `src/index.css`**:
- Add `content-visibility: auto` to `.glass-surface` for off-screen rendering optimization
- Reduce `transition` durations on `.glass-button` from 120ms/150ms to 100ms for snappier feel
- Add `contain: layout style paint` to note cards for rendering isolation

## 7. Debounce Search Input

**Changes in `src/components/Header.tsx`**:
- Make search input uncontrolled with a debounced callback (150ms) to avoid re-rendering the entire note list on every keystroke

## 8. Progressive Render Fix

**Changes in `src/components/NoteGrid.tsx`**:
- Fix `useProgressiveRender` to use `requestIdleCallback` instead of `requestAnimationFrame` so batch rendering doesn't compete with gesture animations

---

## Technical Details

### Files Modified
| File | Change Type |
|------|------------|
| `src/hooks/useRealtimeNote.ts` | Add debounce, multi-table subscription |
| `src/hooks/useNotes.ts` | Optimistic merge for UPDATE events |
| `src/components/NoteGrid.tsx` | Remove layoutId, fix progressive render |
| `src/components/GlassCard.tsx` | Lazy pointer tracking, reduce animation overhead |
| `src/components/NoteEditorDialog.tsx` | Clean dead code, smoother transitions |
| `src/components/EdgeSwipeDrawer.tsx` | Increase elasticity, spring-based drawer |
| `src/components/Header.tsx` | Debounced search input |
| `src/index.css` | Add `content-visibility`, `contain`, snappier transitions |

### No New Dependencies
All changes use existing libraries (Framer Motion, React).
