import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTests, useCreateBooking } from "@/hooks/use-lab";
import { insertBookingSchema } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { CalendarIcon, CheckCircle2, Loader2, Beaker } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

// Extend the schema for form validation including required date
const formSchema = insertBookingSchema.extend({
  bookingDate: z.date({
    required_error: "Please select a date",
  }),
  testId: z.coerce.number().min(1, "Please select a test"),
  age: z.coerce.number().min(1, "Age is required").max(120),
});

type FormValues = z.infer<typeof formSchema>;

export default function BookTest() {
  const { data: tests, isLoading: isLoadingTests } = useTests();
  const createBooking = useCreateBooking();
  const [step, setStep] = useState(1);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientName: "",
      age: undefined,
      phone: "",
      email: "",
      testId: undefined,
      timeSlot: "",
      address: "",
    },
  });

  const onSubmit = (data: FormValues) => {
    // Format date as YYYY-MM-DD string as expected by the backend date type
    const formattedData = {
      ...data,
      bookingDate: format(data.bookingDate, "yyyy-MM-dd"),
    };
    
    // @ts-ignore - casting mismatch between date object and date string
    createBooking.mutate(formattedData, {
      onSuccess: () => {
        setStep(3);
      }
    });
  };

  const nextStep = async () => {
    // Validate fields for current step
    const fieldsToValidate = step === 1 
      ? ['testId', 'bookingDate', 'timeSlot'] as const
      : ['patientName', 'age', 'phone', 'email', 'address'] as const;
      
    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) setStep(step + 1);
  };

  // Success view
  if (step === 3) {
    return (
      <div className="container mx-auto px-4 py-20 min-h-screen flex items-center justify-center bg-slate-50">
        <Card className="w-full max-w-md text-center p-8 border-none shadow-2xl">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </motion.div>
          <h2 className="text-2xl font-bold font-heading text-slate-900 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-600 mb-8">
            We have received your booking request. A confirmation email has been sent to {form.getValues().email}.
          </p>
          <Button onClick={() => window.location.href = '/'} className="w-full">
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold font-heading text-slate-900">Book a Test</h1>
          <p className="text-slate-600 mt-2">Fill in the details below to schedule your appointment.</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className={cn("flex items-center gap-2", step >= 1 ? "text-primary" : "text-slate-400")}>
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2", step >= 1 ? "border-primary bg-primary text-white" : "border-slate-300 bg-white")}>1</div>
            <span className="font-medium hidden sm:inline">Test Details</span>
          </div>
          <div className={cn("w-12 h-0.5 mx-4", step >= 2 ? "bg-primary" : "bg-slate-300")} />
          <div className={cn("flex items-center gap-2", step >= 2 ? "text-primary" : "text-slate-400")}>
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2", step >= 2 ? "border-primary bg-primary text-white" : "border-slate-300 bg-white")}>2</div>
            <span className="font-medium hidden sm:inline">Patient Info</span>
          </div>
        </div>

        <Card className="border-none shadow-xl">
          <CardHeader>
            <CardTitle>{step === 1 ? "Select Test & Time" : "Patient Information"}</CardTitle>
            <CardDescription>
              {step === 1 ? "Choose your preferred test and appointment slot." : "Tell us who this test is for."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                {step === 1 && (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <FormField
                      control={form.control}
                      name="testId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Test Type</FormLabel>
                          <Select 
                            onValueChange={field.onChange} 
                            defaultValue={field.value?.toString()}
                            disabled={isLoadingTests}
                          >
                            <FormControl>
                              <SelectTrigger className="h-12">
                                <SelectValue placeholder={isLoadingTests ? "Loading tests..." : "Choose a test"} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {tests?.map((test) => (
                                <SelectItem key={test.id} value={test.id.toString()}>
                                  <div className="flex flex-col items-start py-1">
                                    <span className="font-medium">{test.name}</span>
                                    <span className="text-xs text-muted-foreground">${(test.price / 100).toFixed(2)} • {test.turnaroundTime}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="bookingDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Preferred Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      "h-12 pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value, "PPP")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  disabled={(date) =>
                                    date < new Date() || date < new Date("1900-01-01")
                                  }
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="timeSlot"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Time Slot</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-12">
                                  <SelectValue placeholder="Select time" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {["08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM"].map((slot) => (
                                  <SelectItem key={slot} value={slot}>
                                    {slot}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <FormField
                      control={form.control}
                      name="patientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Doe" className="h-12" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="age"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Age</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="30" className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input placeholder="+1 (555) 000-0000" className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="john@example.com" className="h-12" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Home Address (for sample collection)</FormLabel>
                          <FormControl>
                            <Input placeholder="123 Main St, Apt 4B" className="h-12" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                )}

                <div className="flex gap-4 pt-4">
                  {step === 2 && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setStep(1)}
                      className="h-12 px-6"
                    >
                      Back
                    </Button>
                  )}
                  {step === 1 ? (
                    <Button 
                      type="button" 
                      onClick={nextStep}
                      className="h-12 px-8 ml-auto"
                    >
                      Next Step
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      disabled={createBooking.isPending}
                      className="h-12 px-8 ml-auto flex-1 md:flex-none"
                    >
                      {createBooking.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Confirming...
                        </>
                      ) : (
                        "Confirm Booking"
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
