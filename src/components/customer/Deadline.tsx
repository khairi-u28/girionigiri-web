"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deadlineText, getMinDeliveryDate } from "@/lib/utils";

interface DeadlineProps {
  cutOffTime: string;
  /** Earliest delivery date and text when the server rendered the page. */
  minDate: string;
  initialText: string;
}

export function Deadline({ cutOffTime, minDate, initialText }: DeadlineProps) {
  const router = useRouter();
  const [text, setText] = useState(initialText);

  useEffect(() => {
    const tick = () => {
      setText(deadlineText(cutOffTime));
      // The cut-off passed while the page was open: get the new delivery days.
      if (getMinDeliveryDate(cutOffTime) !== minDate) router.refresh();
    };
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [cutOffTime, minDate, router]);

  return <small>{text}</small>;
}
