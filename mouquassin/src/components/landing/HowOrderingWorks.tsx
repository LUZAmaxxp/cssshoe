export function HowOrderingWorks() {
  const steps = [
    {
      title: "Choose a pair, or build one",
      body: "Pick your EU size. If you are between two, send us your foot length and we will tell you which to take.",
    },
    {
      title: "We confirm on WhatsApp",
      body: "A person checks the size, the leather and the address with you before anything ships.",
    },
    {
      title: "Pay the courier",
      body: "Cash on delivery. Pairs from the collection can come back within 14 days.",
    },
  ];

  return (
    <section aria-labelledby="how-h" className="bg-cream px-6 py-20 md:px-8 md:py-32">
      <div className="mx-auto max-w-[1400px]">
        <h2
          id="how-h"
          className="max-w-[16ch] font-heading text-[clamp(34px,4.4vw,60px)] font-normal leading-[1.04] tracking-[-0.012em] text-charcoal"
        >
          You pay when the box is in your hands
        </h2>

        <div
          className="mt-12 h-[2px] bg-[linear-gradient(90deg,#c9a876_0_18px,transparent_18px_26px)] bg-[length:26px_2px] bg-repeat-x md:mt-16"
          aria-hidden="true"
        />

        <ol className="mt-8 grid gap-8 list-none p-0 md:grid-cols-3 md:gap-12">
          {steps.map((step) => (
            <li key={step.title}>
              <h3 className="text-[17px] font-medium leading-6 text-charcoal">{step.title}</h3>
              <p className="mt-2 max-w-[38ch] text-[15px] leading-6 text-charcoal/65">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
