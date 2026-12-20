import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Shield } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { loginSchema, registerSchema, LoginFormValues, RegisterFormValues } from '../../lib/validations';

export function LoginPage() {
  const { login, loginAsDemoSuperadmin, navigate, toast } = useStore();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = (values: LoginFormValues) => {
    setError(null);
    try {
      const user = login(values.email, values.password);
      navigate(
        user.role === 'superadmin' || user.role === 'admin'
          ? { page: 'superadmin', section: 'dashboard' }
          : { page: 'account', tab: 'orders' }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E2E8F0] rounded-[14px] p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Connexion</h1>
          <p className="text-sm text-[#475569] mt-1">
            Accédez à vos commandes, adresses de livraison et favoris.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Adresse e-mail</label>
            <input
              type="email"
              {...register('email')}
              placeholder="vous@exemple.ci"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#475569]">Mot de passe</label>
              <button
                type="button"
                onClick={() => navigate({ page: 'forgot-password' })}
                className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Mot de passe oublié ?
              </button>
            </div>
            <input
              type="password"
              {...register('password')}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-[#B91C1C] mt-1">{errors.password.message}</p>}
          </div>

          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium cursor-pointer"
          >
            Se connecter
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
          <button
            type="button"
            onClick={() => {
              try {
                loginAsDemoSuperadmin();
                navigate({ page: 'superadmin', section: 'dashboard' });
              } catch (e) {
                toast(e instanceof Error ? e.message : 'Erreur', 'error');
              }
            }}
            className="w-full py-2.5 px-4 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Shield className="w-4 h-4 text-[#1D4ED8]" />
            <span>Ouvrir l’espace Superadmin (mode local)</span>
          </button>

          <p className="text-xs text-center text-[#64748B]">
            Pas encore de compte ?{' '}
            <button
              type="button"
              onClick={() => navigate({ page: 'register' })}
              className="text-[#1D4ED8] font-medium hover:underline cursor-pointer"
            >
              Créer un compte client
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register: registerAccount, navigate } = useStore();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { phone: '+225 ' },
  });

  const onSubmit = (values: RegisterFormValues) => {
    setError(null);
    try {
      registerAccount(values);
      navigate({ page: 'account', tab: 'profile' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’inscription.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E2E8F0] rounded-[14px] p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Inscription client</h1>
          <p className="text-sm text-[#475569] mt-1">
            Retrouvez l’historique de vos commandes et enregistrez vos adresses à Abidjan.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Nom complet</label>
            <input
              {...register('fullName')}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.fullName && <p className="text-xs text-[#B91C1C] mt-1">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Téléphone (+225)</label>
            <input
              {...register('phone')}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.phone && <p className="text-xs text-[#B91C1C] mt-1">{errors.phone.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Adresse e-mail</label>
            <input
              type="email"
              {...register('email')}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">Mot de passe</label>
            <input
              type="password"
              {...register('password')}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {errors.password && <p className="text-xs text-[#B91C1C] mt-1">{errors.password.message}</p>}
          </div>

          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium cursor-pointer"
          >
            Créer mon compte
          </button>
        </form>

        <p className="text-xs text-center text-[#64748B]">
          Déjà inscrit ?{' '}
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="text-[#1D4ED8] font-medium hover:underline cursor-pointer"
          >
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { navigate, toast } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setSent(true);
    toast('Demande enregistrée.', 'info');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E2E8F0] rounded-[14px] p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Mot de passe oublié</h1>
        {sent ? (
          <p className="text-sm text-[#475569] leading-relaxed">
            En production (Supabase Auth), un lien sécurisé de réinitialisation est envoyé à{' '}
            <span className="font-medium text-[#0F172A]">{email}</span>.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-sm text-[#475569]">
              Indiquez l’adresse e-mail associée à votre compte client.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.ci"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium cursor-pointer"
            >
              Envoyer le lien
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="text-xs text-[#1D4ED8] hover:underline cursor-pointer"
        >
          Retour à la connexion
        </button>
      </div>
    </div>
  );
}
