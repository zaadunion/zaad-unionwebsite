export function LeadersSection() {
  const marqueeWords = [
    "Zeal for Academic Advancement of Da'wa",
    "Union Under SA'ADA",
    "Islamic Da'wa Academy",
    'Academic Excellence',
    'Scholarly Brotherhood',
  ];

  return (
    <section className="py-6">
      <div className="overflow-hidden border-y border-white/10 bg-[#09152B] py-3.5">
        <div className="animate-marquee flex items-center gap-8">
          {[...marqueeWords, ...marqueeWords, ...marqueeWords].map((word, idx) => (
            <div key={idx} className="flex items-center gap-8">
              <span className="font-display text-sm sm:text-base font-semibold tracking-wide text-[#D4D8DD] whitespace-nowrap">
                {word}
              </span>
              <span className="text-[#51C4E5]/80 text-xs" aria-hidden="true">
                ✦
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
