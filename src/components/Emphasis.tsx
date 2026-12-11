/** `**강조**`로 감싼 부분만 굵게 보여 준다. 글자는 그대로 두고 표시만 바꾼다. */
export default function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}
    </>
  );
}
