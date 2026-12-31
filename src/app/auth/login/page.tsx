"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import api, { errorMessage } from "@/lib/axios";
import { AuthCard, Field } from "../AuthCard";

const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setIsLoading(true);
    try {
      await api.post("/api/user/login", values);
      router.push("/chat");
    } catch (error) {
      toast.error(errorMessage(error, "Couldn't sign you in. Try again."));
      setIsLoading(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to open your repositories."
      submitLabel="Sign in"
      isLoading={isLoading}
      onSubmit={handleSubmit(onSubmit)}
      other={{
        text: "New here?",
        label: "Create an account",
        href: "/auth/register",
      }}
    >
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register("email")}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
    </AuthCard>
  );
}
