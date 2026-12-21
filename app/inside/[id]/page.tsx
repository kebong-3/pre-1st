import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InsideClient from "@/components/inside/InsideClient";
import { INSIDE_IDS, isInsideId } from "@/lib/inside";
import { BUILDING_BY_ID } from "@/lib/village";

type Params = Promise<{ id: string }>;

export function generateStaticParams() {
  return INSIDE_IDS.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  return { title: `${BUILDING_BY_ID.get(id)?.label ?? "건물 안"} | 내일은 1학년` };
}

async function InsideRoute({ params }: { params: Params }) {
  const { id } = await params;
  if (!isInsideId(id)) notFound();
  return <InsideClient id={id} />;
}

export default function InsidePage({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-amber-50 text-3xl" aria-busy="true">
          🚪
        </main>
      }
    >
      <InsideRoute params={params} />
    </Suspense>
  );
}
