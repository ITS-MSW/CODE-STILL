import type * as React from "react";

/**
 * A primitive's props, with plain children only. Use it for wrappers that
 * place their own parts around `children`, where a render function from
 * the primitive's state wouldn't make sense.
 */
export type WithChildren<T extends React.ElementType> = Omit<React.ComponentProps<T>, "children"> & {
  children?: React.ReactNode;
};
