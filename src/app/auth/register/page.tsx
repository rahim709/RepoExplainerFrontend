"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import api, { errorMessage } from "@/lib/axios";
import { AuthCard, Field } from "../AuthCard";

const registerSchema = z.object({
  userName: z.string().trim().min(2, "Enter your name"),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setIsLoading(true);
    try {
      await api.post("/api/user/register", values);
      await api.post("/api/user/login", {
        email: values.email,
        password: values.password,
      });
      router.push("/chat");
    } catch (error) {
      toast.error(errorMessage(error, "Couldn't create your account."));
      setIsLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Your repositories and chats are saved to it."
      submitLabel="Create account"
      isLoading={isLoading}
      onSubmit={handleSubmit(onSubmit)}
      other={{
        text: "Already have an account?",
        label: "Sign in",
        href: "/auth/login",
      }}
    >
      <Field
        label="Name"
        autoComplete="name"
        error={errors.userName?.message}
        {...register("userName")}
      />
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
        autoComplete="new-password"
        placeholder="At least 8 characters"
        error={errors.password?.message}
        {...register("password")}
      />
    </AuthCard>
  );
}
