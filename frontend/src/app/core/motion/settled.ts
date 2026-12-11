export async function settled(element: Element, limit = 1000): Promise<void> {
  const animations = (element.getAnimations?.({ subtree: true }) ?? []).filter(
    (animation) => (animation.effect as KeyframeEffect | null)?.target === element,
  );
  if (animations.length === 0) {
    return;
  }
  await Promise.race([
    Promise.allSettled(animations.map((animation) => animation.finished)),
    new Promise((resolve) => setTimeout(resolve, limit)),
  ]);
}
