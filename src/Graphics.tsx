export function Brand({ small = false }: { small?: boolean }) {
  return <span className={small ? 'brand brand-small' : 'brand'}>
    <img src="/brand/logo.svg" alt="" /><span>LineQuorum</span>
  </span>;
}
