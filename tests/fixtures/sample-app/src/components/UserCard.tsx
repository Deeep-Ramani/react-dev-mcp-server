import { useState } from "react";

export interface UserCardProps {
  name: string;
  email: string;
  onSelect?: () => void;
}

export function UserCard({ name, email, onSelect }: UserCardProps) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => { setOpen(!open); onSelect?.(); }}>
      {name} {open && <span>{email}</span>}
    </button>
  );
}
