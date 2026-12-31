"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/login/actions";

const initialState: { error?: string } = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/giri-stamp.svg" alt="" width={112} height={112} className="mx-auto mb-4" />
        <h1 className="text-3xl font-black text-giri-black md:text-4xl">
          Masuk admin
        </h1>
        <p className="mt-2 text-sm font-bold text-giri-mute">
          Giri-giri Onigiri
        </p>
      </div>

      <form
        action={formAction}
        className="border-3 border-giri-black bg-giri-white p-6 shadow-brutal-lg md:p-8"
      >
        <label htmlFor="password" className="mb-3 block text-sm font-black text-giri-black">
          Password admin
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          placeholder="Masukkan password..."
          className="brutal-input mb-4 w-full border-3 border-giri-black bg-giri-white p-3 font-medium transition-shadow"
        />

        {state.error && (
          <div className="mb-4 border-3 border-giri-red bg-giri-white p-3">
            <p className="text-sm font-bold text-giri-red">{state.error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full border-3 border-giri-black bg-giri-yellow px-6 py-4 text-lg font-black text-giri-black shadow-brutal transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-50"
        >
          {pending ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </div>
  );
}
