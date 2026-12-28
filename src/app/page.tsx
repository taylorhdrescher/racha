import Link from "next/link";
import { buttonClass, cardClass, secondaryButtonClass } from "@/components/ui";

const steps = [
  {
    emoji: "👥",
    title: "Crie um grupo",
    text: "República, viagem, churrasco… e mande o link de convite pra galera.",
  },
  {
    emoji: "🧾",
    title: "Lance as despesas",
    text: "Quem pagou, quanto foi e quem participou. O Racha divide até o último centavo.",
  },
  {
    emoji: "🤝",
    title: "Acerte as contas",
    text: "Veja quem deve pagar quem com o menor número de transferências possível.",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-16">
      <section className="space-y-6 pt-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Divida as contas <span className="text-emerald-600">sem treta</span>.
        </h1>
        <p className="mx-auto max-w-xl text-lg text-zinc-600">
          O Racha organiza os gastos da galera e calcula exatamente quem deve
          pagar quem. Chega de planilha e de &quot;depois eu te passo&quot;.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/cadastro" className={buttonClass}>
            Começar grátis
          </Link>
          <Link href="/entrar" className={secondaryButtonClass}>
            Já tenho conta
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {steps.map((step) => (
          <div key={step.title} className={cardClass}>
            <div className="text-3xl" aria-hidden>
              {step.emoji}
            </div>
            <h2 className="mt-3 font-semibold">{step.title}</h2>
            <p className="mt-1 text-sm text-zinc-600">{step.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
