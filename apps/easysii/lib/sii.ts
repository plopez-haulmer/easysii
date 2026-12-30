/**
 * The simulated SII: one constant, the same for everybody, under the RUT of the connection. A real
 * client replaces this function and keeps its shape.
 */
export function READ_SII({ rut }: { rut: string }) {
  return {
    taxpayer: { rut, name: "Ana Pérez", activities: ["Servicios de diseño"], started_at: "2019-03-01" },
    properties: [
      {
        rol: "13101-00123-045",
        address: "Av. Siempre Viva 123",
        comuna: "Santiago",
        fiscal_value: { amount: 85000000, currency: "CLP" },
        contributions_up_to_date: true,
      },
      {
        rol: "13114-00456-012",
        address: "Los Alerces 456, depto. 72",
        comuna: "Las Condes",
        fiscal_value: { amount: 142500000, currency: "CLP" },
        contributions_up_to_date: false,
      },
    ],
  };
}
