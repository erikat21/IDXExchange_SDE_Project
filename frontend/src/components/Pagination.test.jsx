import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Pagination from './Pagination';

describe('Pagination Component', () => {
    test('renders nothing when totalPages is 1 or less', () => {
        const { container } = render(
            <Pagination currentPage={1} totalPages={1} onPageChange={jest.fn()} />
        );
        expect(container.firstChild).toBeNull();
    });

    test('disables Previous on first page and Next on last page', () => {
        const { rerender } = render(
            <Pagination currentPage={1} totalPages={3} onPageChange={jest.fn()} />
        );
        expect(screen.getByRole('button', { name: /prev/i })).toBeDisabled();
        expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();

        rerender(<Pagination currentPage={3} totalPages={3} onPageChange={jest.fn()} />);
        expect(screen.getByRole('button', { name: /prev/i })).toBeEnabled();
        expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
    });

    test('calls onPageChange when clicking a page button or Next/Previous', () => {
        const onPageChange = jest.fn();
        render(<Pagination currentPage={2} totalPages={5} onPageChange={onPageChange} />);

        fireEvent.click(screen.getByRole('button', { name: '3' }));
        expect(onPageChange).toHaveBeenCalledWith(3);

        fireEvent.click(screen.getByRole('button', { name: /next/i }));
        expect(onPageChange).toHaveBeenCalledWith(3);

        fireEvent.click(screen.getByRole('button', { name: /prev/i }));
        expect(onPageChange).toHaveBeenCalledWith(1);
    });

    test('renders ellipsis when totalPages is large', () => {
        render(<Pagination currentPage={1} totalPages={10} onPageChange={jest.fn()} />);
        expect(screen.getAllByText('...').length).toBeGreaterThanOrEqual(1);
    });
});