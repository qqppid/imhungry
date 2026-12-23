import { flipImage } from "@/lib/server/og";

export { size } from "@/lib/server/og";
export const alt = "둥근 밥상이 뒤집혀 다리가 위로 가고 그릇이 날아가는 그림";
export const contentType = "image/png";
export default function Image() { return flipImage({ menus: ["jjajangmyeon", "bibimbap", "donkatsu", "kimchi-jjigae"] }); }
