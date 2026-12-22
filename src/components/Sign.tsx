import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Kind } from "@/lib/areas";
import { Food } from "./ui";

/** 가게 간판. 업종마다 바탕색이 다르다: 한식은 흰 바탕에 빨간 글씨, 중식은 빨강에 노랑, 일식은 남색, 양식은 초록. 넓은 화면에서는 이름 옆에 대표 메뉴 접시를 올린다. */
export function Sign({ kind, back, over, title, under, dishes = [], children }: { kind: Kind | null | undefined; back: { href: string; text: string }; /** 이름 위의 작은 글 */ over?: ReactNode; title: string; /** 이름 밑의 한 줄 */ under?: ReactNode; /** 등록 메뉴 id. 앞의 것부터 올린다 */ dishes?: (string | null | undefined)[]; children?: ReactNode }) {
  const plates = [...new Set(dishes.filter((d) => !!d))].slice(0, title.length > 14 ? 1 : title.length > 8 ? 2 : 3);
  return (
    <div className="band">
      <Link className="back" href={back.href}><ChevronLeft size={22} aria-hidden />{back.text}</Link>
      <div className={`sign ${kind ?? "nation"}`}>
        <div>
          {over && <p>{over}</p>}
          <h1 className={title.length > 14 ? "tiny" : title.length > 8 ? "long" : undefined}>{title}</h1>
          {under && <p>{under}</p>}
        </div>
        {plates.length > 0 && <div className="plates" aria-hidden="true">{plates.map((id) => <Food key={id} id={id} size={168} />)}</div>}
      </div>
      {children}
    </div>
  );
}
