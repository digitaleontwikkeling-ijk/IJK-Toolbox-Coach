/**
 * Buddy, de mascotte van de IJK Toolbox Coach. Klein (rond hoofdje) naast "Coach" bij de berichten van de coach;
 * groot bij de welkomsttekst en op "Hoe werkt de IJK Toolbox Coach?". Naast de naam "Coach" is het plaatje versiering (alt="").
 */
/* eslint-disable @next/next/no-img-element -- statische afbeeldingen; werken ook in de statische demo */
import buddy from "@/assets/buddy.webp";
import avatar from "@/assets/buddy-avatar.webp";

export function BuddyAvatar({ className = "buddy-avatar" }: { className?: string }) {
  return <img src={avatar.src} width={avatar.width} height={avatar.height} alt="" className={className} />;
}

/** "Coach" boven een bericht, met Buddy ervoor. */
export function CoachWie({ className = "gesprek__wie" }: { className?: string }) {
  return (
    <span className={`${className} wie--coach`}>
      <BuddyAvatar />
      Coach
    </span>
  );
}

export function BuddyGroot({ alt, className = "buddy-groot" }: { alt: string; className?: string }) {
  return <img src={buddy.src} width={buddy.width} height={buddy.height} alt={alt} className={className} />;
}
