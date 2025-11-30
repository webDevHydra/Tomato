"use client";
import React from "react";
import { motion } from "framer-motion";
import { Search, User, Moon, Sun, ShoppingCart } from "lucide-react";

type Props = {
  dark: boolean;
  setDark: (v:boolean)=>void;
  cartCount?: number;
  onOpenCart?: ()=>void;
  onOpenAuth?: ()=>void;
};

export default function Header({ dark, setDark, cartCount=0, onOpenCart, onOpenAuth }: Props){
  return (
    <motion.header initial={{ y:-24, opacity:0 }} animate={{ y:0, opacity:1 }} transition={{ duration:0.45 }} className="sticky top-0 z-40 bg-white/60 dark:bg-gray-900/60 backdrop-blur border-b border-gray-100 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl btn-accent flex items-center justify-center text-white">
            <span className="font-black">T</span>
          </div>
          <div>
            <div className="h1-fancy">Tomato</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Fresh food • Fast delivery</div>
          </div>
        </div>

        <div className="flex-1 max-w-2xl mx-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search restaurants or dishes..." className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-amber-300 outline-none transition" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setDark(!dark)} className="icon-btn bg-gray-100 dark:bg-gray-800">
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button onClick={onOpenAuth} className="icon-btn bg-white/80 dark:bg-gray-800 glass card-elev">
            <User className="w-4 h-4" />
          </button>

          <button onClick={onOpenCart} className="relative icon-btn btn-accent">
            <ShoppingCart className="w-4 h-4" />
            {cartCount>0 && <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">{cartCount}</span>}
          </button>
        </div>
      </div>
    </motion.header>
  );
}
