import type { GalleryPhoto } from '@/components/ProjectGallery';

/** Past projects page. Photos live in public/projects (<id>.jpg large, <id>-t.jpg thumbnail). Add a new group here and it appears on the page. */
export const projectsIntro = {
  title: 'Selected projects from our development portfolio',
  lead: 'A look at our residential and multifamily projects delivered by our team, from foundation to finished home – excellence at every stage.',
};

export interface PastProject { id: string; name: string; tag: string; text: string; photos: GalleryPhoto[] }

export const pastProjects: PastProject[] = [
  {
    id: 'completed-homes',
    name: 'Completed Homes',
    tag: 'Single-family and ranch-style homes',
    text: 'Finished homes with clean exteriors, attached garages and quality materials, ready for their owners.',
    photos: [
      { id: 'home-01', alt: 'Completed two-story single-family home with attached garage' },
      { id: 'home-02-n', alt: 'Completed duplex with white siding, brick accents and two garages' },
    ],
  },
  {
    id: 'duplexes-apartments',
    name: 'Duplexes and Apartment Complex',
    tag: 'Multi-family residential',
    text: 'Completed duplex homes and a multi-family apartment community, with modern interiors including open kitchens and finished bathrooms.',
    photos: [
      { id: 'apt-01', alt: 'Aerial view of the completed apartment complex' },
      { id: 'dup-01', alt: 'Completed duplex with matching entrances and garages' },
      { id: 'dup-02', alt: 'Duplex townhomes on a landscaped street' },
      { id: 'apt-02', alt: 'Two-story multi-family building with balconies and garages' },
      { id: 'int-01-n', alt: 'Finished open-plan kitchen and dining area' },
      { id: 'int-02-n', alt: 'Finished bathroom with glass shower and modern vanity' },
    ],
  },
  {
    id: 'single-family-build',
    name: 'Single-Family House Build',
    tag: 'Construction progress',
    text: 'Progress photos from a single-family build: foundation, framing, interior structure and exterior stairs.',
    photos: [
      { id: 'sf-03', alt: 'Foundation and floor system before framing' },
      { id: 'sf-04', alt: 'Foundation and lumber on a wooded lot' },
      { id: 'sf-01', alt: 'Framed walls and roof structure on site' },
      { id: 'sf-02', alt: 'Interior framing with large windows and vaulted roof' },
      { id: 'sf-06', alt: 'Exterior wrap and garage openings on the framed house' },
      { id: 'sf-05', alt: 'Wooden entry stairs and deck being built' },
    ],
  },
  {
    id: 'duplex-construction',
    name: 'Duplex Construction',
    tag: 'Construction progress',
    text: 'A duplex project under construction, showing the framed structure with its weather-resistant wrap in place.',
    photos: [
      { id: 'dx-03', alt: 'Framed duplex building on site' },
      { id: 'dx-01', alt: 'Front of the duplex with framing and wall wrap complete' },
      { id: 'dx-02', alt: 'Duplex street view during construction' },
    ],
  },
];
