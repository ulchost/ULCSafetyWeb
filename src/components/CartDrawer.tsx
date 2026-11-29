import React from 'react';
import { Trash2, X } from 'lucide-react';
import type { CargoConfig, CartItem } from '../types';
import { formatTry } from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  cargo: CargoConfig;
  onClose: () => void;
  onUpdateQty: (productId: number, option: string, delta: number) => void;
  onRemove: (productId: number, option: string) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  cargo,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
}) => {
  if (!open) return null;

  let subtotal = 0;
  let vatTotal = 0;
  for (const it of items) {
    const unit =
      it.product.discount_price && it.product.discount_price > 0
        ? it.product.discount_price
        : it.product.price;
    const net = unit * it.quantity;
    subtotal += net;
    vatTotal += net * ((it.product.vat_rate || 20) / 100);
  }
  const preShipping = subtotal + vatTotal;
  const shippingCost =
    preShipping <= 0
      ? 0
      : cargo.freeThreshold > 0 && preShipping >= cargo.freeThreshold
        ? 0
        : cargo.flatRate;
  const grandTotal = preShipping + shippingCost;
  const remainingForFree = Math.max(0, cargo.freeThreshold - preShipping);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" role="dialog" aria-modal="true" aria-label="Alışveriş Sepeti">
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-950">
            Alışveriş Sepeti ({items.reduce((a, b) => a + b.quantity, 0)} Ürün)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sepeti kapat"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length > 0 && cargo.freeThreshold > 0 && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-100 text-xs text-amber-950">
            {remainingForFree === 0
              ? 'Siparişiniz ücretsiz kargo sınırını geçti.'
              : `Ücretsiz kargo için ${formatTry(remainingForFree)} daha ürün ekleyebilirsiniz.`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">Sepetiniz şu anda boş.</p>
              <p className="text-xs text-slate-500">ULCStore kataloğundan ürün ekleyerek hızlı sipariş verebilirsiniz.</p>
            </div>
          ) : (
            items.map((it) => {
              const unit =
                it.product.discount_price && it.product.discount_price > 0
                  ? it.product.discount_price
                  : it.product.price;
              return (
                <div
                  key={`${it.product.id}-${it.option}`}
                  className="p-3.5 rounded-xl border border-slate-200 flex gap-3"
                >
                  <img
                    src={
                      it.product.image_url ||
                      '/src/assets/images/product_safety_signs_1795913387455.jpg'
                    }
                    alt={it.product.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-sm font-semibold text-slate-950 truncate">{it.product.name}</div>
                    {it.option && <div className="text-xs text-slate-500">{it.option}</div>}
                    <div className="font-mono tabular-nums text-xs font-bold text-slate-900">
                      {formatTry(unit)} + KDV
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center border border-slate-300 rounded-md">
                        <button
                          type="button"
                          aria-label={`${it.product.name} adet azalt`}
                          onClick={() => onUpdateQty(it.product.id, it.option, -1)}
                          className="w-7 h-7 text-xs font-bold hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="w-7 text-center font-mono tabular-nums text-xs font-semibold">
                          {it.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`${it.product.name} adet artır`}
                          onClick={() => onUpdateQty(it.product.id, it.option, 1)}
                          className="w-7 h-7 text-xs font-bold hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`${it.product.name} sepetten çıkar`}
                        onClick={() => onRemove(it.product.id, it.option)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Ara Toplam</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">{formatTry(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>KDV Toplam</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">{formatTry(vatTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kargo</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {shippingCost === 0 ? 'Ücretsiz' : formatTry(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-950">
                <span>Genel Toplam</span>
                <span className="font-mono tabular-nums">{formatTry(grandTotal)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors"
            >
              Siparişi Tamamla (Üye Olmadan / Üye)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
