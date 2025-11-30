"use client";
import React from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import ImageWithFallback from "../figma/ImageWithFallback";

type Item = { id:string; name:string; description?:string; price:number; image?:string; isVeg?:boolean; category?:string };

export default function MenuItemCard({ item, onAdd }: { item: Item; onAdd: (i:Item)=>void }){
  return (
    <motion.div whileHover={{ translateY:-6 }} className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden border dark:border-gray-700 flex flex-col">
      <div className="relative h-44">
        <ImageWithFallback src={item.image} alt={item.name} className="w-full h-full object-cover" />
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">{item.name}</h4>
            <span className="text-orange-500 font-semibold">₹{item.price}</span>
          </div>
          {item.description && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{item.description}</p>}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">{item.category}</div>
          <motion.button whileTap={{ scale:0.95 }} onClick={()=>onAdd(item)} className="btn-accent px-3 py-2 rounded-xl text-white flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
