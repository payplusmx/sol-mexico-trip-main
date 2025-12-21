import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { Language } from '@/lib/i18n';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Eye, EyeOff, Shield, Lock, Mail, Phone, User, Users, Calendar, CheckCircle2, XCircle, Loader2, Globe, Fingerprint, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

async function generateDeviceFingerprint(): Promise<string> {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 'unknown',
    navigator.platform,
  ];
  const fingerprint = components.join('|');
  const encoder = new TextEncoder();
  const data = encoder.encode(fingerprint);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function checkPasswordBreach(password: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const prefix = hashHex.slice(0, 5);
    const suffix = hashHex.slice(5);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      signal: controller.signal,
      headers: { 'Add-Padding': 'true' }
    });
    clearTimeout(timeoutId);
    if (!response.ok) return false;
    const text = await response.text();
    return text.split('\n').some(line => line.split(':')[0].trim() === suffix);
  } catch {
    return false;
  }
}

class RateLimiter {
  private attempts: Map<string, { count: number; lastAttempt:  number; lockoutUntil: number }> = new Map();
  
  check(key: string): { allowed: boolean; waitTime: number; attemptsLeft: number } {
    const now = Date.now();
    const record = this.attempts.get(key) || { count: 0, lastAttempt: 0, lockoutUntil:  0 };
    if (record.lockoutUntil > now) {
      return { allowed: false, waitTime: Math.ceil((record.lockoutUntil - now) / 1000), attemptsLeft: 0 };
    }
    if (now - record.lastAttempt > 15 * 60 * 1000) {
      record.count = 0;
    }
    const maxAttempts = 5;
    const attemptsLeft = Math.max(0, maxAttempts - record.count);
    return { allowed: attemptsLeft > 0, waitTime: 0, attemptsLeft };
  }
  
  recordAttempt(key: string, success: boolean): void {
    const now = Date.now();
    const record = this.attempts.get(key) || { count: 0, lastAttempt: 0, lockoutUntil: 0 };
    if (success) {
      this.attempts.delete(key);
      return;
    }
    record.count++;
    record.lastAttempt = now;
    if (record.count >= 5) {
      const lockoutMinutes = [1, 5, 15, 30, 60][Math.min(record.count - 5, 4)];
      record.lockoutUntil = now + lockoutMinutes * 60 * 1000;
    }
    this.attempts.set(key, record);
  }
}

const rateLimiter = new RateLimiter();

function generateCaptcha(): { question: string; answer: number; display: string; ariaLabel: string } {
  const operations = [
    () => {
      const a = Math.floor(Math.random() * 10) + 1;
      const b = Math.floor(Math.random() * 10) + 1;
      return { question: `${a} + ${b}`, answer: a + b, display: `${a} + ${b} = ? `, ariaLabel: `What is ${a} plus ${b}?` };
    },
    () => {
      const a = Math.floor(Math.random() * 10) + 10;
      const b = Math.floor(Math.random() * 10) + 1;
      return { question: `${a} - ${b}`, answer: a - b, display:  `${a} - ${b} = ?`, ariaLabel: `What is ${a} minus ${b}?` };
    },
    () => {
      const a = Math.floor(Math.random() * 5) + 2;
      const b = Math.floor(Math.random() * 5) + 2;
      return { question: `${a} × ${b}`, answer: a * b, display:  `${a} × ${b} = ?`, ariaLabel: `What is ${a} times ${b}?` };
    }
  ];
  return operations[Math.floor(Math.random() * operations.length)]();
}

const createSignInSchema = (isSpanish: boolean) => z.object({
  email: z.string().trim().min(1, isSpanish ?  'El correo es requerido' : 'Email is required').email(isSpanish ? 'Correo electrónico inválido' : 'Invalid email address').max(255, isSpanish ? 'Correo muy largo' : 'Email too long'),
  password: z.string().min(1, isSpanish ? 'La contraseña es requerida' : 'Password is required').min(6, isSpanish ? 'Mínimo 6 caracteres' : 'Minimum 6 characters')
});

interface AuthProps {
  language: Language;
  onLanguageChange?:  (lang: Language) => void;
}

interface PasswordStrength {
  score: number;
  label: string;
  labelEs: string;
  color: string;
  requirements: { met: boolean; text: string; textEs: string }[];
}

function calculatePasswordStrength(password: string): PasswordStrength {
  const requirements = [
    { met: password.length >= 8, text: '8+ characters', textEs: '8+ caracteres' },
    { met:  /[A-Z]/.test(password), text: 'Uppercase letter', textEs: 'Letra mayúscula' },
    { met: /[a-z]/.test(password), text: 'Lowercase letter', textEs: 'Letra minúscula' },
    { met:  /[0-9]/.test(password), text: 'Number', textEs: 'Número' },
    { met: /[!@#$%^&*(),.?":{}|<>]/.test(password), text: 'Special character', textEs: 'Carácter especial' },
    { met: password.length >= 12, text: '12+ characters (bonus)', textEs: '12+ caracteres (bonus)' },
    { met: !/(. )\1{2,}/.test(password), text: 'No repeated chars', textEs: 'Sin caracteres repetidos' },
  ];
  const score = requirements.filter(r => r.met).length;
  if (score <= 2) return { score, label: 'Weak', labelEs: 'Débil', color: 'bg-red-500', requirements };
  if (score <= 4) return { score, label: 'Fair', labelEs: 'Regular', color: 'bg-orange-500', requirements };
  if (score <= 5) return { score, label: 'Good', labelEs: 'Buena', color: 'bg-yellow-500', requirements };
  return { score, label: 'Strong', labelEs: 'Fuerte', color: 'bg-green-500', requirements };
}

export const Auth = ({ language:  initialLanguage, onLanguageChange }: AuthProps) => {
  const navigate = useNavigate();
  const { signIn:  authSignIn } = useAuth();
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordBreached, setPasswordBreached] = useState<boolean | null>(null);
  const [checkingBreach, setCheckingBreach] = useState(false);
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>('');
  const isSpanish = language === 'es';

  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [lockoutTime, setLockoutTime] = useState(0);

  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [signUpBirthDate, setSignUpBirthDate] = useState('');
  const [signUpRole, setSignUpRole] = useState<string>('single_male');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);

  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength>({ score: 0, label: '', labelEs: '', color: '', requirements: [] });
  const [verificationStep, setVerificationStep] = useState<'form' | 'verify-email'>('form');

  useEffect(() => {
    generateDeviceFingerprint().then(setDeviceFingerprint);
  }, []);

  useEffect(() => {
    if (lockoutTime > 0) {
      const timer = setInterval(() => {
        setLockoutTime(prev => Math.max(0, prev - 1));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lockoutTime]);

  const handleLanguageChange = useCallback((newLang: Language) => {
    setLanguage(newLang);
    onLanguageChange?.(newLang);
    document.documentElement.lang = newLang;
  }, [onLanguageChange]);

  useEffect(() => {
    if (signUpPassword.length >= 8) {
      const timer = setTimeout(async () => {
        setCheckingBreach(true);
        const breached = await checkPasswordBreach(signUpPassword);
        setPasswordBreached(breached);
        setCheckingBreach(false);
      }, 800);
      return () => clearTimeout(timer);
    } else {
      setPasswordBreached(null);
    }
  }, [signUpPassword]);

  useEffect(() => {
    setPasswordStrength(calculatePasswordStrength(signUpPassword));
  }, [signUpPassword]);

  const verifyCaptcha = useCallback(() => {
    const isCorrect = parseInt(captchaInput) === captcha.answer;
    setCaptchaVerified(isCorrect);
    if (!isCorrect) {
      setCaptcha(generateCaptcha());
      setCaptchaInput('');
      toast({
        title: isSpanish ? 'Verificación incorrecta' : 'Incorrect verification',
        description: isSpanish ? 'Por favor intenta de nuevo' : 'Please try again',
        variant: 'destructive',
      });
    }
    return isCorrect;
  }, [captchaInput, captcha.answer, isSpanish]);

  const calculateAge = useCallback((birthDate: string): number => {
    const birth = new Date(birthDate);
    const today = new Date();
    const age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    return monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate()) ? age - 1 : age;
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const rateCheck = rateLimiter.check(signInEmail);
    if (!rateCheck.allowed) {
      setLockoutTime(rateCheck.waitTime);
      toast({
        title: isSpanish ? 'Cuenta bloqueada temporalmente' : 'Account temporarily locked',
        description: isSpanish ? `Demasiados intentos.Espera ${Math.ceil(rateCheck.waitTime / 60)} minutos.` : `Too many attempts.Wait ${Math.ceil(rateCheck.waitTime / 60)} minutes.`,
        variant: 'destructive',
      });
      return;
    }
    const schema = createSignInSchema(isSpanish);
    const validation = schema.safeParse({ email: signInEmail, password:  signInPassword });
    if (!validation.success) {
      toast({
        title: isSpanish ? 'Error de validación' : 'Validation error',
        description: validation.error.errors[0].message,
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);
    try {
      await authSignIn(signInEmail, signInPassword);
      rateLimiter.recordAttempt(signInEmail, true);
      console.info('[Security] Successful login', { email: signInEmail.substring(0, 3) + '***', fingerprint: deviceFingerprint.substring(0, 8) });
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single();
        const userIsAdmin = (profile as any)?.is_admin === true;
        toast({
          title: isSpanish ? 'Bienvenido!' : 'Welcome!',
          description: isSpanish ? 'Sesión iniciada correctamente' : 'Signed in successfully',
        });
        navigate(userIsAdmin ? '/admin' :  '/');
      }
    } catch (error:  any) {
      rateLimiter.recordAttempt(signInEmail, false);
      const rateCheck = rateLimiter.check(signInEmail);
      toast({
        title: isSpanish ? 'Error al iniciar sesión' : 'Sign in error',
        description: rateCheck.attemptsLeft > 0 ? `${error.message} (${rateCheck.attemptsLeft} ${isSpanish ? 'intentos restantes' : 'attempts left'})` : isSpanish ? 'Cuenta bloqueada temporalmente' : 'Account temporarily locked',
        variant: 'destructive',
      });
      if (rateCheck.waitTime > 0) {
        setLockoutTime(rateCheck.waitTime);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('[SIGNUP] Starting signup process');
    console.log('[SIGNUP] Form data:', { email: signUpEmail, name: signUpName, role: signUpRole, birthDate:  signUpBirthDate, phone: signUpPhone });
    
    // Verify CAPTCHA
    if (!captchaVerified) {
      const verified = verifyCaptcha();
      if (!verified) {
        console.log('[SIGNUP] CAPTCHA verification failed');
        toast({
          title: isSpanish ? 'Verificación requerida' : 'Verification required',
          description: isSpanish ? 'Por favor completa la verificación matemática' : 'Please complete the math verification',
          variant: 'destructive',
        });
        return;
      }
    }

    // Basic validations
    if (!signUpEmail || !signUpPassword || !signUpName || !signUpBirthDate) {
      toast({
        title: isSpanish ? 'Campos requeridos' : 'Required fields',
        description: isSpanish ? 'Por favor completa todos los campos obligatorios' : 'Please fill all required fields',
        variant: 'destructive',
      });
      return;
    }

    if (signUpPassword.length < 8) {
      toast({
        title: isSpanish ? 'Contraseña muy corta' : 'Password too short',
        description: isSpanish ? 'La contraseña debe tener al menos 8 caracteres' : 'Password must be at least 8 characters',
        variant: 'destructive',
      });
      return;
    }

    if (signUpPassword !== signUpConfirmPassword) {
      toast({
        title: isSpanish ? 'Error' : 'Error',
        description: isSpanish ? 'Las contraseñas no coinciden' : 'Passwords do not match',
        variant: 'destructive',
      });
      return;
    }

    if (passwordBreached) {
      toast({
        title: isSpanish ? 'Contraseña comprometida' : 'Password compromised',
        description: isSpanish ? 'Esta contraseña aparece en filtraciones de datos.Por favor elige otra.' : 'This password appears in data breaches.Please choose another.',
        variant: 'destructive',
      });
      return;
    }

    const age = calculateAge(signUpBirthDate);
    if (age < 18) {
      toast({
        title: isSpanish ? 'Edad insuficiente' : 'Age requirement',
        description: isSpanish ? 'Debes ser mayor de 18 años' : 'You must be 18 or older',
        variant: 'destructive',
      });
      return;
    }

    if (! termsAccepted || !privacyAccepted) {
      toast({
        title: isSpanish ? 'Términos requeridos' : 'Terms required',
        description: isSpanish ? 'Debes aceptar los términos y política de privacidad' : 'You must accept terms and privacy policy',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      console.log('[SIGNUP] Calling Supabase auth.signUp...');
      
      // DIRECT SUPABASE SIGNUP - ENTERPRISE GRADE
      const { data:  signUpData, error: signUpError } = await supabase.auth.signUp({
        email: signUpEmail,
        password:  signUpPassword,
        options:  {
          data: {
            full_name: signUpName,
            role: signUpRole
          }
        }
      });

      if (signUpError) {
        console.error('[SIGNUP] Supabase signup error:', signUpError);
        throw signUpError;
      }

      console.log('[SIGNUP] Signup successful, user ID:', signUpData.user?. id);

      if (signUpData.user) {
        console.log('[SIGNUP] Waiting for trigger to create profile...');
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        console.log('[SIGNUP] Updating profile with additional data...');
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            phone: signUpPhone || null,
            birth_date: signUpBirthDate,
            role: signUpRole,
            age_verified: true,
            age_verified_at: new Date().toISOString(),
            device_fingerprint: deviceFingerprint,
          })
          .eq('id', signUpData.user.id);

        if (updateError) {
          console.error('[SIGNUP] Profile update error:', updateError);
        } else {
          console.log('[SIGNUP] Profile updated successfully');
        }
      }

      console.log('[SIGNUP] Signup process completed successfully');
      toast({
        title: isSpanish ? '¡Registro exitoso!' :  'Sign up successful!',
        description:  isSpanish ? 'Por favor verifica tu correo electrónico' : 'Please verify your email',
      });
      
      setVerificationStep('verify-email');
    } catch (error: any) {
      console.error('[SIGNUP] Error during signup:', error);
      toast({
        title: isSpanish ? 'Error al registrarse' : 'Sign up error',
        description: error.message || (isSpanish ? 'Error desconocido' : 'Unknown error'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatLockoutTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const maxBirthDate = new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0];

  if (verificationStep === 'verify-email') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-cyan-50 p-4 safe-area-inset">
        <Card className="w-full max-w-md border-pink-200/50 shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-r from-pink-400 to-cyan-400 rounded-full flex items-center justify-center">
              <Mail className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
            </div>
            <CardTitle className="text-xl sm:text-2xl bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent">
              {isSpanish ? 'Verifica tu correo' : 'Verify your email'}
            </CardTitle>
            <CardDescription className="text-sm sm:text-base">
              {isSpanish ?  `Enviamos un enlace de verificación a ${signUpEmail}` : `We sent a verification link to ${signUpEmail}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-4 sm:px-6">
            <p className="text-sm text-muted-foreground text-center">
              {isSpanish ? 'Haz clic en el enlace del correo para activar tu cuenta' : 'Click the link in the email to activate your account'}
            </p>
            <Button variant="outline" className="w-full h-12 text-base border-pink-300 hover:bg-pink-50 active:bg-pink-100" onClick={() => setVerificationStep('form')}>
              {isSpanish ? 'Volver al inicio de sesión' : 'Back to sign in'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-white to-cyan-50 p-4 safe-area-inset">
      <Card className="w-full max-w-md border-pink-200/50 shadow-xl relative">
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
          <Select value={language} onValueChange={(val) => handleLanguageChange(val as Language)}>
            <SelectTrigger className="w-[90px] sm:w-[110px] h-9 sm:h-10 text-xs sm:text-sm border-pink-200 bg-white/80 backdrop-blur" aria-label={isSpanish ? 'Seleccionar idioma' : 'Select language'}>
              <Globe className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="es">Español</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <CardHeader className="text-center pt-12 sm:pt-8 pb-2 space-y-3">
          <div className="mx-auto w-16 h-16 sm:w-18 sm:h-18 bg-gradient-to-r from-pink-400 to-cyan-400 rounded-full flex items-center justify-center shadow-lg">
            <Shield className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
          </div>
          <CardTitle className="text-2xl sm:text-3xl bg-gradient-to-r from-pink-500 to-cyan-500 bg-clip-text text-transparent font-bold">
            {isSpanish ? 'Bienvenido' : 'Welcome'}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm flex items-center justify-center gap-1. 5">
            <Fingerprint className="w-3 h-3 sm:w-4 sm:h-4 text-pink-400" />
            {isSpanish ? 'Plataforma segura con encriptación E2E' : 'Secure platform with E2E encryption'}
          </CardDescription>
        </CardHeader>

        <CardContent className="px-4 sm:px-6 pb-6">
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-5 h-11 sm:h-12 bg-pink-100/50 p-1 rounded-lg">
              <TabsTrigger value="signin" className="h-full text-sm sm:text-base font-medium rounded-md data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]: to-cyan-400 data-[state=active]:text-white data-[state=active]:shadow-md transition-all">
                {isSpanish ?  'Iniciar Sesión' : 'Sign In'}
              </TabsTrigger>
              <TabsTrigger value="signup" className="h-full text-sm sm:text-base font-medium rounded-md data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-400 data-[state=active]:to-cyan-400 data-[state=active]:text-white data-[state=active]: shadow-md transition-all">
                {isSpanish ? 'Registrarse' : 'Sign Up'}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-0">
              <form onSubmit={handleSignIn} className="space-y-4">
                {lockoutTime > 0 && (
                  <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg text-center" role="alert">
                    <div className="flex items-center justify-center gap-2 text-red-600">
                      <AlertTriangle className="w-4 h-4 sm:w-5 sm: h-5" />
                      <p className="text-sm sm:text-base font-medium">
                        {isSpanish ? 'Cuenta bloqueada' : 'Account locked'}:  {formatLockoutTime(lockoutTime)}
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label htmlFor="signin-email" className="flex items-center gap-2 text-sm sm:text-base font-medium">
                    <Mail className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Correo Electrónico' : 'Email'}
                  </Label>
                  <Input id="signin-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={signInEmail} onChange={(e) => setSignInEmail(e.target.value)} required disabled={lockoutTime > 0} className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400 focus:border-pink-400" placeholder={isSpanish ? 'tu@email.com' : 'your@email.com'} />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signin-password" className="flex items-center gap-2 text-sm sm: text-base font-medium">
                    <Lock className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Contraseña' : 'Password'}
                  </Label>
                  <div className="relative">
                    <Input id="signin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={signInPassword} onChange={(e) => setSignInPassword(e.target.value)} required disabled={lockoutTime > 0} className="h-12 sm: h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400 pr-12" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1. 5 text-gray-400 hover:text-gray-600 active:text-gray-800 touch-manipulation" aria-label={showPassword ? (isSpanish ? 'Ocultar contraseña' :  'Hide password') : (isSpanish ? 'Mostrar contraseña' : 'Show password')}>
                      {showPassword ?  <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                
                <Button type="submit" className="w-full h-12 sm:h-11 text-base sm: text-sm font-semibold bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 active:from-pink-600 active:to-cyan-600 text-white shadow-md transition-all" disabled={loading || lockoutTime > 0}>
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      {isSpanish ? 'Iniciando.. .' : 'Signing in...'}
                    </>
                  ) : (
                    isSpanish ? 'Iniciar Sesión' : 'Sign In'
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-0">
              <form onSubmit={handleSignUp} className="space-y-3 sm:space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name" className="flex items-center gap-2 text-sm font-medium">
                    <User className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Nombre Completo' : 'Full Name'}
                  </Label>
                  <Input id="signup-name" type="text" autoComplete="name" value={signUpName} onChange={(e) => setSignUpName(e.target.value)} required className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400" placeholder={isSpanish ? 'Juan Pérez' : 'John Doe'} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="flex items-center gap-2 text-sm font-medium">
                    <Mail className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Correo Electrónico' : 'Email'}
                  </Label>
                  <Input id="signup-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={signUpEmail} onChange={(e) => setSignUpEmail(e.target.value)} required className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400" placeholder={isSpanish ? 'tu@email.com' : 'your@email.com'} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-phone" className="flex items-center gap-2 text-sm font-medium">
                    <Phone className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Teléfono (opcional)' : 'Phone (optional)'}
                  </Label>
                  <Input id="signup-phone" type="tel" inputMode="tel" autoComplete="tel" value={signUpPhone} onChange={(e) => setSignUpPhone(e.target.value)} className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400" placeholder="+52 55 1234 5678" />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-birthdate" className="flex items-center gap-2 text-sm font-medium">
                    <Calendar className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Fecha de Nacimiento' : 'Date of Birth'}
                  </Label>
                  <Input id="signup-birthdate" type="date" value={signUpBirthDate} onChange={(e) => setSignUpBirthDate(e.target.value)} required max={maxBirthDate} className="h-12 sm:h-11 text-base sm: text-sm border-pink-200 focus:ring-2 focus:ring-pink-400" />
                  {signUpBirthDate && (
                    <p className={cn("text-xs flex items-center gap-1 mt-1", calculateAge(signUpBirthDate) >= 18 ? "text-green-600" : "text-red-500")}>
                      {calculateAge(signUpBirthDate) >= 18 ? (
                        <><CheckCircle2 className="w-3. 5 h-3.5" />{isSpanish ? 'Edad verificada' : 'Age verified'}</>
                      ) : (
                        <><XCircle className="w-3.5 h-3.5" />{isSpanish ? 'Debes ser mayor de 18' : 'Must be 18 or older'}</>
                      )}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-role" className="flex items-center gap-2 text-sm font-medium">
                    <Users className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Tipo de Cuenta' : 'Account Type'}
                  </Label>
                  <Select value={signUpRole} onValueChange={setSignUpRole}>
                    <SelectTrigger className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-pink-200 z-50">
                      <SelectItem value="single_male">{isSpanish ? '👨 Hombre Soltero' : '👨 Single Male'}</SelectItem>
                      <SelectItem value="single_female">{isSpanish ? '👩 Mujer Soltera' : '👩 Single Female'}</SelectItem>
                      <SelectItem value="couple">{isSpanish ? '💑 Pareja' : '💑 Couple'}</SelectItem>
                      <SelectItem value="swinger">{isSpanish ?  '🔄 Swinger' : '🔄 Swinger'}</SelectItem>
                      <SelectItem value="creator">{isSpanish ? '⭐ Creador de Contenido' : '⭐ Content Creator'}</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isSpanish ? 'Selecciona el tipo de cuenta que mejor te describa' : 'Select the account type that best describes you'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="flex items-center gap-2 text-sm font-medium">
                    <Lock className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Contraseña' : 'Password'}
                  </Label>
                  <div className="relative">
                    <Input id="signup-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={signUpPassword} onChange={(e) => setSignUpPassword(e.target.value)} required className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus:ring-2 focus:ring-pink-400 pr-12" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 touch-manipulation">
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  
                  {signUpPassword && (
                    <div className="space-y-2 mt-2">
                      <div className="flex gap-1">
                        {[...Array(7)].map((_, i) => (
                          <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-all duration-300', i < passwordStrength.score ? passwordStrength.color : 'bg-gray-200')} />
                        ))}
                      </div>
                      
                      <div className="flex justify-between items-center flex-wrap gap-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          {isSpanish ? passwordStrength.labelEs : passwordStrength.label}
                        </p>
                        {checkingBreach && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            {isSpanish ? 'Verificando.. .' : 'Checking...'}
                          </p>
                        )}
                        {passwordBreached === true && (
                          <p className="text-xs text-red-500 flex items-center gap-1 font-medium">
                            <XCircle className="w-3.5 h-3.5" />
                            {isSpanish ? 'Contraseña filtrada!' : 'Password leaked!'}
                          </p>
                        )}
                        {passwordBreached === false && ! checkingBreach && (
                          <p className="text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isSpanish ? 'No encontrada en filtraciones' : 'Not found in breaches'}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-confirm-password" className="text-sm font-medium">
                    {isSpanish ? 'Confirmar Contraseña' : 'Confirm Password'}
                  </Label>
                  <div className="relative">
                    <Input id="signup-confirm-password" type={showConfirmPassword ?  'text' : 'password'} autoComplete="new-password" value={signUpConfirmPassword} onChange={(e) => setSignUpConfirmPassword(e.target.value)} required className="h-12 sm:h-11 text-base sm:text-sm border-pink-200 focus: ring-2 focus:ring-pink-400 pr-12" />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 touch-manipulation">
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {signUpConfirmPassword && signUpPassword !== signUpConfirmPassword && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                      <XCircle className="w-3.5 h-3.5" />
                      {isSpanish ? 'Las contraseñas no coinciden' : 'Passwords do not match'}
                    </p>
                  )}
                  {signUpConfirmPassword && signUpPassword === signUpConfirmPassword && signUpPassword.length > 0 && (
                    <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isSpanish ? 'Las contraseñas coinciden' : 'Passwords match'}
                    </p>
                  )}
                </div>

                <div className="space-y-2 p-3 sm:p-4 bg-gradient-to-r from-pink-50 to-cyan-50 rounded-xl border border-pink-200">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Shield className="w-4 h-4 text-pink-400" />
                    {isSpanish ? 'Verificación Humana' : 'Human Verification'}
                  </Label>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex-1 bg-white rounded-lg px-3 py-2.5 font-mono text-lg sm:text-xl text-center border-2 border-pink-200 select-none" aria-label={captcha.ariaLabel}>
                      {captcha.display}
                    </div>
                    <Input
                      type="number"
                      inputMode="numeric"
                      value={captchaInput}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCaptchaInput(value);
                        if (parseInt(value) === captcha.answer) {
                          setCaptchaVerified(true);
                        } else {
                          setCaptchaVerified(false);
                        }
                      }}
                      placeholder="?"
                      className="w-16 sm:w-20 h-12 text-center text-lg border-pink-200 focus:ring-2 focus:ring-pink-400"
                      aria-label={isSpanish ? 'Tu respuesta' : 'Your answer'}
                    />
                    <Button type="button" variant="outline" size="icon" onClick={() => { setCaptcha(generateCaptcha()); setCaptchaInput(''); setCaptchaVerified(false); }} className="h-12 w-12 border-pink-300 hover:bg-pink-50 active:bg-pink-100" aria-label={isSpanish ? 'Nuevo captcha' : 'New captcha'}>
                      🔄
                    </Button>
                  </div>
                  {captchaVerified && (
                    <p className="text-xs text-green-600 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isSpanish ? 'Verificado!' : 'Verified!'}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-start gap-3">
                    <Checkbox id="terms" checked={termsAccepted} onCheckedChange={(checked) => setTermsAccepted(checked as boolean)} className="mt-0.5 h-5 w-5 border-pink-300 data-[state=checked]:bg-pink-400 data-[state=checked]: border-pink-400" />
                    <Label htmlFor="terms" className="text-xs sm:text-sm text-muted-foreground cursor-pointer leading-tight">
                      {isSpanish ? 'Acepto los términos y condiciones del servicio' : 'I accept the terms and conditions of service'}
                    </Label>
                  </div>
                  <div className="flex items-start gap-3">
                    <Checkbox id="privacy" checked={privacyAccepted} onCheckedChange={(checked) => setPrivacyAccepted(checked as boolean)} className="mt-0.5 h-5 w-5 border-pink-300 data-[state=checked]:bg-pink-400 data-[state=checked]:border-pink-400" />
                    <Label htmlFor="privacy" className="text-xs sm:text-sm text-muted-foreground cursor-pointer leading-tight">
                      {isSpanish ? 'Acepto la política de privacidad y confirmo ser mayor de 18 años' : 'I accept the privacy policy and confirm I am 18 or older'}
                    </Label>
                  </div>
                </div>

                <Button type="submit" className="w-full h-12 sm:h-11 text-base sm:text-sm font-semibold bg-gradient-to-r from-pink-400 to-cyan-400 hover:from-pink-500 hover:to-cyan-500 active:from-pink-600 active:to-cyan-600 text-white shadow-md transition-all mt-2" disabled={loading || !termsAccepted || ! privacyAccepted || passwordBreached === true}>
                  {loading ?  (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      {isSpanish ? 'Registrando...' : 'Signing up...'}
                    </>
                  ) : (
                    isSpanish ? 'Crear Cuenta Segura' : 'Create Secure Account'
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1. 5 pt-2">
                  <Shield className="w-3.5 h-3.5 text-pink-400" />
                  {isSpanish ? 'Protegido con encriptación de extremo a extremo' : 'Protected with end-to-end encryption'}
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
