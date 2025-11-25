import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string;
    title?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '', title, ...props }) => {
    return (
        <div className={`glass-panel ${className}`} {...props}>
            {title && (
                <h3 className="card-title">{title}</h3>
            )}
            {children}
        </div>
    );
};
