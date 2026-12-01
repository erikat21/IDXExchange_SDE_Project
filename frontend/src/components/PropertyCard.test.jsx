import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PropertyCard from './PropertyCard';

const sampleProperty = {
    id: 101,
    L_ListingID: 55501,
    L_Address: '123 University Dr',
    L_City: 'Irvine',
    L_State: 'CA',
    L_Zip: '92612',
    L_SystemPrice: 925000,
    L_Keyword2: 3,
    LM_Dec_3: 2,
    BathroomsHalf: 1,
    LM_Int2_3: 1850,
    L_Photos: [],
};

describe('PropertyCard Component', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        console.error.mockRestore();
    });

    test('renders price, address, beds, baths, and sqft', () => {
        render(
            <MemoryRouter>
                <PropertyCard property={sampleProperty} />
            </MemoryRouter>
        );

        expect(screen.getByText(/123 University Dr, Irvine, CA 92612/i)).toBeInTheDocument();
        expect(screen.getByText(/925,000/)).toBeInTheDocument();
        expect(screen.getByText(/3\s*beds/i)).toBeInTheDocument();
        expect(screen.getByText(/2\s*baths/i)).toBeInTheDocument();
        expect(screen.getByText(/1850\s*sqft/i)).toBeInTheDocument();
        expect(console.error).not.toHaveBeenCalled();
    });

    test('navigates to property detail route when clicked', () => {
        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route path="/" element={<PropertyCard property={sampleProperty} />} />
                    <Route path="/property/:id" element={<div>Detail View</div>} />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(screen.getByText(/123 University Dr, Irvine, CA 92612/i));
        expect(screen.getByText('Detail View')).toBeInTheDocument();
    });

    test('calls onToggleFav with listing id and stops navigation propagation', () => {
        const handleToggleFav = jest.fn();

        render(
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route
                        path="/"
                        element={
                            <PropertyCard
                                property={sampleProperty}
                                isFav={false}
                                onToggleFav={handleToggleFav}
                            />
                        }
                    />
                    <Route path="/property/:id" element={<div>Detail View</div>} />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole('button', { name: /add to favorites/i }));

        expect(handleToggleFav).toHaveBeenCalledTimes(1);
        expect(handleToggleFav).toHaveBeenCalledWith(101);
        expect(screen.queryByText('Detail View')).not.toBeInTheDocument();
    });

    test('renders filled heart and remove label when isFav is true', () => {
        render(
            <MemoryRouter>
                <PropertyCard property={sampleProperty} isFav={true} onToggleFav={jest.fn()} />
            </MemoryRouter>
        );

        expect(screen.getByRole('button', { name: /remove from favorites/i })).toHaveTextContent('♥');
    });

    test('falls back cleanly when optional fields are missing', () => {
        render(
            <MemoryRouter>
                <PropertyCard property={{ L_ListingID: 777 }} />
            </MemoryRouter>
        );

        expect(screen.getByText(/0/)).toBeInTheDocument();
        expect(screen.getByText(/N\/A\s*beds/i)).toBeInTheDocument();
        expect(screen.getByText(/N\/A\s*sqft/i)).toBeInTheDocument();
    });
});