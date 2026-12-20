import { z } from 'zod';

const ivorianPhoneRegex = /^(\+?225[\s-]?)?(01|05|07|25|27)[\s-]?(\d{2}[\s-]?){3}\d{2}$|^\+?225[\s-]?\d{8,10}$/;

export const checkoutSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(3, 'Veuillez renseigner votre nom complet.'),
  customerPhone: z
    .string()
    .trim()
    .refine(
      (v) => ivorianPhoneRegex.test(v.replace(/\s+/g, ' ')) || v.replace(/\D/g, '').length >= 8,
      'Numéro de téléphone ivoirien invalide (ex. +225 07 08 45 12 30).'
    ),
  customerEmail: z
    .string()
    .trim()
    .email('Adresse e-mail invalide.')
    .optional()
    .or(z.literal('')),
  deliveryZoneId: z.string().min(1, 'Veuillez choisir une zone / commune de livraison.'),
  quartier: z.string().trim().min(2, 'Veuillez indiquer votre quartier.'),
  detailedAddress: z.string().trim().min(5, 'Veuillez préciser l’adresse de livraison.'),
  landmark: z.string().trim().min(3, 'Indiquez un point de repère pour le livreur.'),
  deliveryInstructions: z.string().trim().max(350).optional().or(z.literal('')),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Veuillez saisir une adresse e-mail valide.'),
  consented: z.boolean().refine((v) => v === true, {
    message: 'Veuillez accepter de recevoir nos communications.',
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide.'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères.'),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(3, 'Nom complet requis.'),
  phone: z.string().trim().min(8, 'Numéro de téléphone requis (+225).'),
  email: z.string().trim().email('Adresse e-mail invalide.'),
  password: z.string().min(6, 'Au moins 6 caractères requis.'),
});

export const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Nom requis.'),
  phone: z.string().trim().min(8, 'Téléphone requis.'),
  email: z.string().trim().email('E-mail invalide.'),
  subject: z.string().trim().min(3, 'Objet requis.'),
  message: z.string().trim().min(10, 'Veuillez détailler votre demande (10 caractères min.).'),
});

export const productSchema = z.object({
  name: z.string().trim().min(3, 'Nom du produit requis.'),
  slug: z.string().trim().min(2, 'Slug requis.'),
  shortDescription: z.string().trim().min(10, 'Description courte requise.'),
  description: z.string().trim().min(15, 'Description détaillée requise.'),
  priceFcfa: z.number().int().positive('Le prix doit être supérieur à 0 FCFA.'),
  promoPriceFcfa: z.number().int().nonnegative().nullable(),
  categoryId: z.string().min(1, 'Catégorie requise.'),
  brandId: z.string().min(1, 'Marque requise.'),
  reference: z.string().trim().min(2, 'Référence requise.'),
  sku: z.string().trim().min(2, 'SKU unique requis.'),
  stockQuantity: z.number().int().nonnegative('Le stock ne peut pas être négatif.'),
  lowStockThreshold: z.number().int().nonnegative(),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nom requis.'),
  slug: z.string().trim().min(2, 'Slug requis.'),
  description: z.string().trim(),
  image: z.string().trim(),
  isActive: z.boolean(),
  sortOrder: z.number().int().nonnegative(),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
export type NewsletterFormValues = z.infer<typeof newsletterSchema>;
export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ContactFormValues = z.infer<typeof contactSchema>;
