import Link from "next/link";

interface LayarShellProps {
  currentStep: 1 | 2 | 3 | 4;
  children: React.ReactNode;
}

const STEPS = [
  { num: 1, label: "Film" },
  { num: 2, label: "Kursi" },
  { num: 3, label: "Makanan & minuman" },
  { num: 4, label: "Tiket" },
];

export default function LayarShell({ currentStep, children }: LayarShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F4E8] text-[#2B241E] print:bg-white">
      {/* Header Atas */}
      <header className="border-b border-[#E6DEC8] bg-[#FFFDF8] print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          {/* Brand LAYAR. */}
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7A0E17] text-white">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                <path d="M13 5v2" />
                <path d="M13 17v2" />
                <path d="M13 11v2" />
              </svg>
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#2B241E]">
              LAYAR.
            </span>
          </Link>

          {/* Menu Navigasi */}
          <nav className="flex items-center gap-7 text-sm font-semibold">
            <Link
              href="/"
              className={
                currentStep === 1
                  ? "text-[#7A0E17]"
                  : "text-[#6E6459] transition hover:text-[#2B241E]"
              }
            >
              Film
            </Link>
            <span
              className={
                currentStep > 1 ? "text-[#7A0E17]" : "text-[#6E6459]"
              }
            >
              Pemesanan
            </span>
          </nav>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-7 print:max-w-full print:p-0">
        {/* Stepper 4 Langkah */}
        <ol className="mb-7 flex flex-wrap items-center gap-2.5 text-xs print:hidden">
          {STEPS.map((step, index) => {
            const isCompleted = step.num < currentStep;
            const isActive = step.num === currentStep;

            return (
              <li key={step.num} className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? "bg-[#7A0E17] text-white"
                      : "bg-[#E4D4AE] text-[#6B5A38]"
                  }`}
                >
                  {isCompleted ? "✓" : step.num}
                </span>
                <span
                  className={
                    isActive
                      ? "font-bold text-[#2B241E]"
                      : "font-medium text-[#7A7065]"
                  }
                >
                  {step.label}
                </span>
                {index < STEPS.length - 1 && (
                  <span className="ml-1 text-[#B9AE9A]">›</span>
                )}
              </li>
            );
          })}
        </ol>

        {children}
      </main>

      {/* Footer */}
      <footer className="mt-12 bg-[#E5D4AF] print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs text-[#4C4134]">
          <p>
            <strong className="font-bold text-[#2B241E]">LAYAR.</strong> /
            Bioskop &amp; pemesanan tiket
          </p>
          <p>© 2026 LAYAR.</p>
        </div>
      </footer>
    </div>
  );
}