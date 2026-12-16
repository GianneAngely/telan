// Wording follows the sources below. Telan records and passes on; it never says to stop, skip or change a medicine.

export const LEAFLET = {
  label: 'WHO-recommended patient information, isoniazid/rifampicin (2025)',
  url: 'https://extranet.who.int/prequal/key-resources/documents/tb085-75mg150mg-tablet-who-recommended-text-pil',
}
export const NHS = {
  label: 'University Hospitals Dorset NHS, Tuberculosis and your treatment',
  url: 'https://www.uhd.nhs.uk/uploads/about/docs/our_publications/patient_information_leaflets/respiratory/Tuberculosis-and-your-treatment.pdf',
}

type Symptom = { name: string; urgent: boolean; reply: string; source: typeof LEAFLET }

const CONTACT_NOW =
  'Contact your clinic right away. A health worker decides what happens with your medicine, not this app. Your treatment supporter can see this report.'

export const SYMPTOMS: Symptom[] = [
  {
    name: 'Orange or red urine',
    urgent: false,
    reply:
      'This is the colour of rifampicin, one of your medicines. WHO patient information says it does not need medical attention. If your urine is dark brown instead, report that.',
    source: LEAFLET,
  },
  {
    name: 'Feeling sick',
    urgent: false,
    reply:
      'Your treatment supporter can see this report. Speak with a health worker straight away if you also have belly pain, itching, dark urine, pale stools, or yellow eyes or skin.',
    source: LEAFLET,
  },
  { name: 'Yellow eyes or skin', urgent: true, reply: CONTACT_NOW, source: LEAFLET },
  { name: 'Dark brown urine', urgent: true, reply: CONTACT_NOW, source: LEAFLET },
  { name: 'Rash or swollen face', urgent: true, reply: CONTACT_NOW, source: LEAFLET },
  { name: 'Tingling or numb hands or feet', urgent: true, reply: CONTACT_NOW, source: LEAFLET },
  { name: 'Blurred or changed vision', urgent: true, reply: CONTACT_NOW, source: NHS },
]

export const isUrgent = (name: string) => SYMPTOMS.some((s) => s.name === name && s.urgent)
