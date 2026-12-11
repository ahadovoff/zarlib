/** Shapka ostida osilib turgan Yangi yil chiroqlari (faqat bezak, CSS bilan miltillaydi) */
export function Girlyanda() {
  return (
    <div aria-hidden="true" className="girlyanda">
      {Array.from({ length: 64 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  )
}
