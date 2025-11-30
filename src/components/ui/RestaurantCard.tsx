"use client";
import React from "react";
import { motion } from "framer-motion";
import { Star, Clock } from "lucide-react";
import ImageWithFallback from "../figma/ImageWithFallback";

type R = {
  id:string; name:string; cuisine:string; rating:number; deliveryTime:string; image?:string; isOpen:boolean;
};

export default function RestaurantCard({ r, onOpen }: { r:R, onOpen: (r:R)=>void }){
  return (
    <motion.article whileHover={{ translateY:-6, boxShadow:"0 20px 40px rgba(2,6,23,0.12)" }} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden border dark:border-gray-700 cursor-pointer" onClick={() => onOpen(r)}>
      <div className="relative h-44">
        <ImageWithFallback src={r.image} alt={r.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute left-4 bottom-4 text-white">
          <h3 className="font-semibold text-lg">{r.name}</h3>
          <div className="text-sm opacity-90">{r.cuisine}</div>
        </div>
      </div>

      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Star className="w-4 h-4 text-yellow-400" />
            <strong>{r.rating}</strong>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Clock className="w-4 h-4" />
            <span>{r.deliveryTime}</span>
          </div>
        </div>
        <div className={`badge ${r.isOpen ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{r.isOpen ? "Open" : "Closed"}</div>
      </div>
    </motion.article>
  );
}
