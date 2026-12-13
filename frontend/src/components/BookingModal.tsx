import type { EventItem } from '../api/types';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (updatedSeats: number) => void;
}

export function BookingModal(_props: BookingModalProps) {
  return <div>BookingModal stub</div>;
}
