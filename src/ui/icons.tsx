const Icon = ({ d, name }: { d: string; name?: string }) => (
  <svg class={name} viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
export const Zap = () => <Icon d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />;
export const Tick = () => <Icon name="tick" d="m5 12 5 5 9-10" />;
export const Alert = () => <Icon d="M12 8v5M12 16.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18" />;
export const Spin = () => <Icon name="spin" d="M21 12a9 9 0 1 1-6-8.5" />;
export const Sliders = () => <Icon d="M4 7h9M19 7h1M4 17h1M11 17h9M19 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0M11 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0" />;
export const Close = () => <Icon d="M6 6l12 12M18 6 6 18" />;
export const Grip = () => <Icon d="M8 5h.01M8 12h.01M8 19h.01M16 5h.01M16 12h.01M16 19h.01" />;
