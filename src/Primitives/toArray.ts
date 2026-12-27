import React from 'react';
export default function toArray(children: React.ReactNode): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
    ) {
      result.push(...toArray(child.props.children));
    } else if (child != null) {
      result.push(child);
    }
  });
  return result;
}
