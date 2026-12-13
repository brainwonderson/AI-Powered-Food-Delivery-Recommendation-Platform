const rupiahNumberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

export const formatRupiah = (value) => {
  const amount = Number(value);
  return `Rp ${rupiahNumberFormatter.format(Number.isFinite(amount) ? amount : 0)}`;
};
