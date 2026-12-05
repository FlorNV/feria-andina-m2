import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import { DespachoApp, EstadoRaiz } from "./tienda";

export const useAppDispatch: () => DespachoApp = useDispatch;
export const useAppSelector: TypedUseSelectorHook<EstadoRaiz> = useSelector;
