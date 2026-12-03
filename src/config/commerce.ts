/**
 * Simulated checkout options. Every value here is illustrative: it is not a
 * store policy, a confirmed shipping rate or a real payment integration.
 * Adjust freely for the demo; nothing else hard-codes these amounts.
 */
import type { ARS } from "../domain/types.ts";

export type DeliveryMethodId = "retiro" | "envio";
export type PaymentMethodId = "mercado-pago" | "transferencia";

export interface DeliveryMethod {
  id: DeliveryMethodId;
  label: string;
  description: string;
  /** Illustrative cost in whole ARS. */
  cost: ARS;
}

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
  description: string;
}

export const deliveryMethods: readonly DeliveryMethod[] = [
  {
    id: "retiro",
    label: "Retiro en el local",
    description: "Sin costo en esta demo. Horarios y dirección a confirmar.",
    cost: 0,
  },
  {
    id: "envio",
    label: "Envío a domicilio (simulado)",
    description: "Costo ilustrativo. No se calcula por destino ni se informan plazos.",
    cost: 18000,
  },
];

export const paymentMethods: readonly PaymentMethod[] = [
  {
    id: "mercado-pago",
    label: "Mercado Pago (simulado)",
    description: "No se abre Mercado Pago ni se genera ningún cobro.",
  },
  {
    id: "transferencia",
    label: "Transferencia bancaria (simulada)",
    description: "No se muestran datos bancarios ni se espera ninguna transferencia.",
  },
];

/** Fictional buyer shown in the checkout. Nothing is collected from the visitor. */
export const demoCustomer = {
  name: "Cliente de demostración",
  note: "Datos ficticios. En esta demo no te pedimos nombre, documento, dirección ni datos de pago.",
} as const;
